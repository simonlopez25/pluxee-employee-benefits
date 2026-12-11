from __future__ import annotations

from datetime import UTC, datetime

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.constants import UserRole
from app.core.errors import AppError, ConflictError, NotFoundError
from app.core.security import hash_password, verify_password
from app.models.department import Department
from app.models.user import User
from app.schemas.auth import UserPublic
from app.schemas.user import ChangePasswordRequest, UserCreate, UserUpdateRequest, UserListPageResponse
from app.services._mapping import to_public
from app.services.audit_service import (
    audit_user_create,
    audit_user_deactivate,
    audit_user_reactivate,
    audit_user_update,
)

INVALID_CURRENT_PASSWORD = "La contraseña actual no es correcta"  # noqa: S105
EMAIL_ALREADY_EXISTS = "Ya existe un usuario con ese correo electrónico"
DEPARTMENT_NOT_FOUND = "El departamento no existe"
DEPARTMENT_NOT_FOUND_OR_INACTIVE = "El departamento no existe o está inactivo"
EMPLOYEE_INACTIVE = "No se puede editar un empleado desactivado"
SELF_DEACTIVATION = "No puedes desactivarte a ti mismo"
ALREADY_DEACTIVATED = "El empleado ya está desactivado"
SELF_REACTIVATION = "No puedes reactivarte a ti mismo"
EMPLOYEE_ALREADY_ACTIVE = "El empleado ya está activo"
EMPLOYEE_NOT_FOUND = "El empleado no existe"
SELF_ROLE_DOWNGRADE = "Un administrador no puede degradar su propio rol"
ADMIN_DEPARTMENT_NOT_ALLOWED = "Un administrador no puede tener un departamento asignado"
DEPARTMENT_REQUIRED = "Un empleado debe tener un departamento asignado"


def change_password(db: Session, user: User, data: ChangePasswordRequest) -> UserPublic:
    if not verify_password(data.current_password, user.password_hash):
        raise AppError(
            INVALID_CURRENT_PASSWORD,
            status_code=400,
            code="invalid_current_password",
        )

    user.password_hash = hash_password(data.new_password)
    user.must_change_password = False
    db.commit()
    db.refresh(user)
    return to_public(user)


def create_employee(db: Session, payload: UserCreate, actor_id: int | None = None) -> UserPublic:
    if db.scalar(select(User.id).where(User.email == payload.email)) is not None:
        raise ConflictError(EMAIL_ALREADY_EXISTS)

    department = db.get(Department, payload.department_id)
    if department is None or not department.is_active:
        raise NotFoundError(DEPARTMENT_NOT_FOUND_OR_INACTIVE)

    user = User(
        email=payload.email,
        full_name=payload.full_name.strip(),
        password_hash=hash_password(payload.temporary_password),
        department_id=payload.department_id,
        role=UserRole.EMPLOYEE.value,
        is_active=True,
        must_change_password=True,
    )
    db.add(user)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise ConflictError(EMAIL_ALREADY_EXISTS) from exc
    db.refresh(user)

    if actor_id is not None:
        audit_user_create(db, actor_id, user)
        db.commit()

    return to_public(user)


def update_employee(
    db: Session,
    user_id: int,
    current_user: User,
    payload: UserUpdateRequest,
) -> UserPublic:
    user = _get_user_or_404(db, user_id)

    if not user.is_active:
        raise AppError(
            EMPLOYEE_INACTIVE,
            status_code=400,
            code="employee_inactive",
        )

    before_data = {
        "email": user.email,
        "full_name": user.full_name,
        "role": user.role,
        "department_id": user.department_id,
        "is_active": user.is_active,
    }

    update_data = payload.model_dump(exclude_unset=True)

    if "role" in update_data:
        _validate_role_change(current_user, user_id, update_data["role"])

    if "email" in update_data:
        _ensure_email_is_available(db, update_data["email"], exclude_id=user_id)

    if "department_id" in update_data and update_data["department_id"] is not None:
        _ensure_department_exists(db, update_data["department_id"])

    update_data = _validate_and_normalize_role_department(update_data, user)

    for field, value in update_data.items():
        setattr(user, field, value)

    db.commit()
    db.refresh(user)

    audit_user_update(db, current_user.id, user, before_data)
    db.commit()

    return to_public(user)


def deactivate_employee(
    db: Session,
    user_id: int,
    current_user: User,
) -> UserPublic:
    user = _get_user_or_404(db, user_id)

    if current_user.id == user_id:
        raise AppError(
            SELF_DEACTIVATION,
            status_code=400,
            code="self_deactivation",
        )

    if not user.is_active:
        raise AppError(
            ALREADY_DEACTIVATED,
            status_code=400,
            code="already_deactivated",
        )

    user.is_active = False
    user.deactivated_at = datetime.now(UTC)
    db.commit()
    db.refresh(user)

    audit_user_deactivate(db, current_user.id, user)
    db.commit()

    return to_public(user)


def reactivate_employee(
    db: Session,
    user_id: int,
    current_user: User,
) -> UserPublic:
    user = _get_user_or_404(db, user_id)

    if current_user.id == user_id:
        raise AppError(
            SELF_REACTIVATION,
            status_code=400,
            code="self_reactivation",
        )

    if user.is_active:
        raise AppError(
            EMPLOYEE_ALREADY_ACTIVE,
            status_code=400,
            code="employee_already_active",
        )

    user.is_active = True
    user.deactivated_at = None
    db.commit()
    db.refresh(user)

    audit_user_reactivate(db, current_user.id, user)
    db.commit()

    return to_public(user)


def list_users(db: Session, page: int = 1, size: int = 20) -> UserListPageResponse:
    from sqlalchemy import func
    total = db.scalar(select(func.count(User.id))) or 0
    offset = (page - 1) * size
    statement = select(User).order_by(User.id).offset(offset).limit(size)
    users = list(db.scalars(statement).all())
    return UserListPageResponse(
        items=[to_public(user) for user in users],
        total=total,
        page=page,
        size=size,
    )


def _get_user_or_404(db: Session, user_id: int) -> User:
    user = db.get(User, user_id)
    if user is None:
        raise NotFoundError(EMPLOYEE_NOT_FOUND)
    return user


def _validate_role_change(current_user: User, user_id: int, new_role: str) -> None:
    if current_user.id == user_id and new_role != UserRole.ADMIN.value:
        raise AppError(
            SELF_ROLE_DOWNGRADE,
            status_code=400,
            code="self_role_downgrade",
        )


def _validate_and_normalize_role_department(update_data: dict, user: User) -> dict:
    final_role = update_data.get("role", user.role)

    if final_role == UserRole.ADMIN.value:
        if "department_id" in update_data and update_data["department_id"] is not None:
            raise AppError(
                ADMIN_DEPARTMENT_NOT_ALLOWED,
                status_code=400,
                code="admin_department_not_allowed",
            )
        update_data["department_id"] = None
        return update_data

    if update_data.get("department_id", user.department_id) is None:
        raise AppError(
            DEPARTMENT_REQUIRED,
            status_code=400,
            code="department_required",
        )
    return update_data


def _ensure_email_is_available(db: Session, email: str, *, exclude_id: int) -> None:
    statement = select(User.id).where(
        User.email == email,
        User.id != exclude_id,
    )
    if db.scalar(statement) is not None:
        raise ConflictError(EMAIL_ALREADY_EXISTS)


def _ensure_department_exists(db: Session, department_id: int) -> None:
    department = db.get(Department, department_id)
    if department is None:
        raise NotFoundError(DEPARTMENT_NOT_FOUND)
