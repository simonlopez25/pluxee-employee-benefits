from __future__ import annotations

from datetime import date
from decimal import Decimal

from sqlalchemy import Select, func, or_, select
from sqlalchemy.engine import Row
from sqlalchemy.orm import Session

from app.core.constants import ExpenseStatus, UserRole
from app.models import (
    Benefit,
    Department,
    DepartmentBudget,
    EmployeeAssignment,
    Expense,
    GlobalBudget,
    Package,
    User,
)
from app.services.budget_queries import month_range

ZERO = Decimal("0")
CONSUMING_STATUSES = (ExpenseStatus.APPROVED.value, ExpenseStatus.PENDING.value)


def global_budget_amount(db: Session, period: date) -> Decimal | None:
    return db.scalar(select(GlobalBudget.amount).where(GlobalBudget.period == period))


def active_employees_count(db: Session) -> int:
    return (
        db.scalar(
            select(func.count(User.id)).where(
                User.role == UserRole.EMPLOYEE.value,
                User.is_active.is_(True),
            )
        )
        or 0
    )


def _active_assignments(*columns) -> Select:
    return (
        select(*columns)
        .select_from(EmployeeAssignment)
        .join(User, User.id == EmployeeAssignment.user_id)
        .join(Package, Package.id == EmployeeAssignment.package_id)
        .where(
            EmployeeAssignment.is_active.is_(True),
            Package.is_active.is_(True),
            User.is_active.is_(True),
            User.role == UserRole.EMPLOYEE.value,
        )
    )


def employees_with_package_count(db: Session) -> int:
    statement = _active_assignments(func.count(func.distinct(EmployeeAssignment.user_id)))
    return db.scalar(statement) or 0


def assigned_amount(db: Session) -> Decimal:
    statement = _active_assignments(func.coalesce(func.sum(EmployeeAssignment.assigned_amount), 0))
    return db.scalar(statement) or ZERO


def consumption_by_status(db: Session, period: date) -> dict[str, tuple[Decimal, int]]:
    start, end = month_range(period)
    rows = db.execute(
        select(
            Expense.status,
            func.coalesce(func.sum(Expense.amount), 0),
            func.count(Expense.id),
        )
        .where(
            Expense.status.in_(CONSUMING_STATUSES),
            Expense.expense_date >= start,
            Expense.expense_date < end,
        )
        .group_by(Expense.status)
    ).all()
    return {status: (amount or ZERO, count) for status, amount, count in rows}


def consumption_by_benefit(db: Session, period: date) -> list[Row]:
    start, end = month_range(period)
    total = func.coalesce(func.sum(Expense.amount), 0)
    return list(
        db.execute(
            select(
                Benefit.id.label("benefit_id"),
                Benefit.name.label("benefit_name"),
                total.label("amount"),
            )
            .select_from(Benefit)
            .outerjoin(
                Expense,
                (Expense.benefit_id == Benefit.id)
                & Expense.status.in_(CONSUMING_STATUSES)
                & (Expense.expense_date >= start)
                & (Expense.expense_date < end),
            )
            .group_by(Benefit.id, Benefit.name, Benefit.is_active)
            .having(or_(Benefit.is_active.is_(True), func.sum(Expense.amount) > 0))
            .order_by(Benefit.name)
        ).all()
    )


def department_budgets_with_consumption(db: Session, period: date) -> list[Row]:
    start, end = month_range(period)
    consumed = func.coalesce(func.sum(Expense.amount), 0)
    return list(
        db.execute(
            select(
                Department.id.label("department_id"),
                Department.name.label("department_name"),
                Department.currency,
                DepartmentBudget.amount.label("allocated_amount"),
                consumed.label("consumed_amount"),
            )
            .select_from(DepartmentBudget)
            .join(GlobalBudget, GlobalBudget.id == DepartmentBudget.global_budget_id)
            .join(Department, Department.id == DepartmentBudget.department_id)
            .outerjoin(User, User.department_id == Department.id)
            .outerjoin(
                Expense,
                (Expense.user_id == User.id)
                & Expense.status.in_(CONSUMING_STATUSES)
                & (Expense.expense_date >= start)
                & (Expense.expense_date < end),
            )
            .where(GlobalBudget.period == period)
            .group_by(
                Department.id,
                Department.name,
                Department.currency,
                DepartmentBudget.amount,
            )
            .order_by(Department.name)
        ).all()
    )


def pending_expenses(db: Session, limit: int) -> list[Row]:
    return list(
        db.execute(
            select(
                Expense.id.label("expense_id"),
                Expense.description,
                User.full_name.label("employee_name"),
                Benefit.name.label("benefit_name"),
                Expense.amount,
                Expense.expense_date,
            )
            .select_from(Expense)
            .join(User, User.id == Expense.user_id)
            .join(Benefit, Benefit.id == Expense.benefit_id)
            .where(Expense.status == ExpenseStatus.PENDING.value)
            .order_by(Expense.created_at, Expense.id)
            .limit(limit)
        ).all()
    )


def pending_total_count(db: Session) -> int:
    return (
        db.scalar(
            select(func.count(Expense.id)).where(Expense.status == ExpenseStatus.PENDING.value)
        )
        or 0
    )
