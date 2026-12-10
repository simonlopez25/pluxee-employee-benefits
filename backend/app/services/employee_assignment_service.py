from __future__ import annotations

from datetime import date
from decimal import Decimal

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.errors import ConflictError, NotFoundError, ValidationError
from app.models.department_budget import DepartmentBudget
from app.models.employee_assignment import EmployeeAssignment
from app.models.expense import Expense
from app.models.expense_allocation import ExpenseAllocation
from app.models.global_budget import GlobalBudget
from app.models.package import Package
from app.models.user import User
from app.schemas.employee_assignment import (
    AssignPackageResult,
    EmployeeAssignmentResponse,
    EmployeeAssignmentRow,
)
from app.services.budget_queries import first_day, month_range

PACKAGE_NOT_FOUND = "Paquete no encontrado"
PACKAGE_INACTIVE = "El paquete está inactivo y no se puede asignar ni ajustar"
ASSIGNMENT_NOT_FOUND = "Asignación no encontrada"
NO_BUDGET_THIS_MONTH = "El departamento no tiene presupuesto para este mes"
NOT_ENOUGH_BUDGET = "No hay presupuesto suficiente en el departamento para este mes"
AMOUNT_BELOW_CONSUMED = (
    "No se puede reducir el importe por debajo del saldo ya consumido por el empleado"
)


def list_package_assignments(db: Session, package_id: int) -> list[EmployeeAssignmentRow]:
    package = _get_package_or_404(db, package_id)
    employees = _active_employees(db, package.department_id)
    assignments = _assignments_by_user(db, package_id)
    consumed_by_assignment = _consumed_amounts(db, [a.id for a in assignments.values()])

    rows = []
    for employee in employees:
        assignment = assignments.get(employee.id)
        consumed = consumed_by_assignment.get(assignment.id, Decimal("0")) if assignment else None
        rows.append(
            EmployeeAssignmentRow(
                user_id=employee.id,
                full_name=employee.full_name,
                assignment_id=assignment.id if assignment else None,
                assigned_amount=assignment.assigned_amount if assignment else None,
                consumed_amount=consumed,
            )
        )
    return rows


def assign_package(db: Session, package_id: int) -> AssignPackageResult:
    package = _get_package_or_404(db, package_id)
    if not package.is_active:
        raise ConflictError(PACKAGE_INACTIVE)

    employees = _active_employees(db, package.department_id)
    assignments = _assignments_by_user(db, package_id)
    new_employees = [employee for employee in employees if employee.id not in assignments]

    _check_budget(db, package.department_id, package.default_amount * len(new_employees))

    for employee in new_employees:
        db.add(
            EmployeeAssignment(
                package_id=package.id,
                user_id=employee.id,
                assigned_amount=package.default_amount,
            )
        )
    db.commit()

    return AssignPackageResult(
        package_id=package.id,
        assigned_count=len(new_employees),
        already_assigned_count=len(employees) - len(new_employees),
    )


def update_assigned_amount(
    db: Session, assignment_id: int, new_amount: Decimal
) -> EmployeeAssignmentResponse:
    assignment = db.get(EmployeeAssignment, assignment_id)
    if assignment is None:
        raise NotFoundError(ASSIGNMENT_NOT_FOUND)

    package = db.get(Package, assignment.package_id)
    if not package.is_active:
        raise ConflictError(PACKAGE_INACTIVE)

    consumed = _get_consumed_amount(db, assignment_id)
    if new_amount < consumed:
        raise ValidationError(AMOUNT_BELOW_CONSUMED)

    employee = db.get(User, assignment.user_id)
    _check_budget(db, employee.department_id, new_amount - assignment.assigned_amount)

    assignment.assigned_amount = new_amount
    db.commit()
    return EmployeeAssignmentResponse.model_validate(assignment)


def _get_consumed_amount(db: Session, assignment_id: int) -> Decimal:
    return _consumed_amounts(db, [assignment_id]).get(assignment_id, Decimal("0"))


def _consumed_amounts(db: Session, assignment_ids: list[int]) -> dict[int, Decimal]:
    if not assignment_ids:
        return {}
    period_start, period_end = month_range(date.today())

    rows = db.execute(
        select(
            ExpenseAllocation.employee_assignment_id,
            func.coalesce(func.sum(ExpenseAllocation.amount), 0),
        )
        .join(Expense, Expense.id == ExpenseAllocation.expense_id)
        .where(
            ExpenseAllocation.employee_assignment_id.in_(assignment_ids),
            Expense.status.in_(("APPROVED", "PENDING")),
            Expense.expense_date >= period_start,
            Expense.expense_date < period_end,
        )
        .group_by(ExpenseAllocation.employee_assignment_id)
    ).all()
    return {assignment_id: Decimal(str(amount)) for assignment_id, amount in rows}


def _get_package_or_404(db: Session, package_id: int) -> Package:
    package = db.get(Package, package_id)
    if package is None:
        raise NotFoundError(PACKAGE_NOT_FOUND)
    return package


def _active_employees(db: Session, department_id: int) -> list[User]:
    statement = (
        select(User)
        .where(
            User.department_id == department_id,
            User.role == "EMPLOYEE",
            User.is_active.is_(True),
        )
        .order_by(User.full_name)
    )
    return list(db.scalars(statement).all())


def _assignments_by_user(db: Session, package_id: int) -> dict[int, EmployeeAssignment]:
    statement = select(EmployeeAssignment).where(EmployeeAssignment.package_id == package_id)
    assignments = {}
    for assignment in db.scalars(statement).all():
        assignments[assignment.user_id] = assignment
    return assignments


def _check_budget(db: Session, department_id: int, extra_amount: Decimal) -> None:
    if extra_amount <= 0:
        return

    budget = db.scalar(
        select(DepartmentBudget.amount)
        .join(GlobalBudget, GlobalBudget.id == DepartmentBudget.global_budget_id)
        .where(
            DepartmentBudget.department_id == department_id,
            GlobalBudget.period == first_day(date.today()),
        )
    )
    if budget is None:
        raise ConflictError(NO_BUDGET_THIS_MONTH)

    already_assigned = db.scalar(
        select(func.sum(EmployeeAssignment.assigned_amount))
        .join(User, User.id == EmployeeAssignment.user_id)
        .where(
            User.department_id == department_id,
            User.is_active.is_(True),
            EmployeeAssignment.is_active.is_(True),
        )
    )
    if already_assigned is None:
        already_assigned = 0

    if already_assigned + extra_amount > budget:
        raise ConflictError(NOT_ENOUGH_BUDGET)
