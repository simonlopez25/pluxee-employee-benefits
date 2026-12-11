from __future__ import annotations

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.constants import DEFAULT_CURRENCY, UserRole
from app.core.errors import ConflictError, NotFoundError
from app.models.department import Department
from app.models.package import Package
from app.models.user import User
from app.schemas.department import (
    DepartmentCreate,
    DepartmentListResponse,
    DepartmentPackageSummary,
    DepartmentUpdate,
)
from app.services._persistence import ensure_name_is_available, save_or_conflict
from app.services.audit_service import (
    audit_department_create,
    audit_department_deactivate,
    audit_department_reactivate,
    audit_department_update,
)

NAME_TAKEN_MESSAGE = "Ya existe un departamento con ese nombre."
ALREADY_INACTIVE_MESSAGE = "El departamento ya está desactivado."
ALREADY_ACTIVE_MESSAGE = "El departamento ya está activo."
HAS_ACTIVE_EMPLOYEES_MESSAGE = (
    "No se puede desactivar un departamento con empleados activos. "
    "Cámbialos de departamento o dalos de baja antes."
)


def list_departments(db: Session, *, is_active: bool | None = None) -> list[DepartmentListResponse]:
    statement = select(Department).order_by(Department.name)
    if is_active is not None:
        statement = statement.where(Department.is_active == is_active)
    departments = list(db.scalars(statement).all())

    if not departments:
        return []

    dept_ids = [dept.id for dept in departments]

    employee_counts_rows = db.execute(
        select(User.department_id, func.count(User.id))
        .where(
            User.department_id.in_(dept_ids),
            User.role == UserRole.EMPLOYEE.value,
            User.is_active.is_(True),
        )
        .group_by(User.department_id)
    ).all()
    employee_count_by_dept: dict[int, int] = {
        dept_id: int(count) for dept_id, count in employee_counts_rows if dept_id is not None
    }

    active_package_rows = db.execute(
        select(Package.id, Package.name, Package.department_id)
        .where(
            Package.department_id.in_(dept_ids),
            Package.is_active.is_(True),
        )
        .order_by(Package.id)
    ).all()
    packages_by_dept: dict[int, list[DepartmentPackageSummary]] = {
        dept_id: [] for dept_id in dept_ids
    }
    for pkg_id, pkg_name, pkg_dept_id in active_package_rows:
        if pkg_dept_id in packages_by_dept:
            packages_by_dept[pkg_dept_id].append(DepartmentPackageSummary(id=pkg_id, name=pkg_name))

    return [
        DepartmentListResponse(
            id=dept.id,
            name=dept.name,
            currency=dept.currency,
            is_active=dept.is_active,
            created_at=dept.created_at,
            employee_count=employee_count_by_dept.get(dept.id, 0),
            packages=packages_by_dept.get(dept.id, []),
        )
        for dept in departments
    ]


def get_department(db: Session, department_id: int) -> Department:
    department = db.get(Department, department_id)
    if department is None:
        raise NotFoundError("El departamento no existe.")
    return department


def create_department(
    db: Session,
    data: DepartmentCreate,
    actor_id: int | None = None,
) -> Department:
    ensure_name_is_available(db, Department, data.name, message=NAME_TAKEN_MESSAGE)
    department = Department(name=data.name, currency=DEFAULT_CURRENCY)
    department = save_or_conflict(db, department, message=NAME_TAKEN_MESSAGE)
    if actor_id is not None:
        audit_department_create(db, actor_id, department)
        db.commit()
    return department


def update_department(
    db: Session,
    department_id: int,
    data: DepartmentUpdate,
    actor_id: int | None = None,
) -> Department:
    department = get_department(db, department_id)
    before_data = {
        "id": department.id,
        "name": department.name,
        "currency": department.currency,
        "is_active": department.is_active,
    }
    ensure_name_is_available(
        db,
        Department,
        data.name,
        message=NAME_TAKEN_MESSAGE,
        exclude_id=department_id,
    )
    department.name = data.name
    department = save_or_conflict(db, department, message=NAME_TAKEN_MESSAGE)
    if actor_id is not None:
        audit_department_update(db, actor_id, department, before_data)
        db.commit()
    return department


def deactivate_department(db: Session, department_id: int, actor_id: int) -> Department:
    department = get_department(db, department_id)
    if not department.is_active:
        raise ConflictError(ALREADY_INACTIVE_MESSAGE)
    if _count_active_employees(db, department_id) > 0:
        raise ConflictError(HAS_ACTIVE_EMPLOYEES_MESSAGE)

    department.is_active = False
    audit_department_deactivate(db, actor_id, department)
    db.commit()
    db.refresh(department)
    return department


def reactivate_department(db: Session, department_id: int, actor_id: int) -> Department:
    department = get_department(db, department_id)
    if department.is_active:
        raise ConflictError(ALREADY_ACTIVE_MESSAGE)

    department.is_active = True
    audit_department_reactivate(db, actor_id, department)
    db.commit()
    db.refresh(department)
    return department


def _count_active_employees(db: Session, department_id: int) -> int:
    return db.scalar(
        select(func.count(User.id)).where(
            User.department_id == department_id,
            User.role == UserRole.EMPLOYEE.value,
            User.is_active.is_(True),
        )
    )
