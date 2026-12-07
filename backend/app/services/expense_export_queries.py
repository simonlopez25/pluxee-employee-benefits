from __future__ import annotations

from datetime import date

from sqlalchemy import select
from sqlalchemy.engine import Row
from sqlalchemy.orm import Session, aliased

from app.models import Benefit, Department, Expense, User


def expenses_for_export(
    db: Session,
    start: date,
    end: date,
    statuses: list[str],
    user_id: int | None,
    benefit_id: int | None,
) -> list[Row]:
    reviewer = aliased(User)
    statement = (
        select(
            Expense.id.label("expense_id"),
            Expense.expense_date,
            User.full_name.label("employee_name"),
            User.email.label("employee_email"),
            Department.name.label("department_name"),
            Department.currency,
            Benefit.name.label("benefit_name"),
            Expense.description,
            Expense.amount,
            Expense.status,
            reviewer.full_name.label("reviewer_name"),
            Expense.reviewed_at,
            Expense.rejection_reason,
        )
        .select_from(Expense)
        .join(User, User.id == Expense.user_id)
        .join(Department, Department.id == User.department_id)
        .join(Benefit, Benefit.id == Expense.benefit_id)
        .outerjoin(reviewer, reviewer.id == Expense.reviewed_by_id)
        .where(
            Expense.status.in_(statuses),
            Expense.expense_date >= start,
            Expense.expense_date < end,
        )
        .order_by(Expense.expense_date, Expense.id)
    )
    if user_id is not None:
        statement = statement.where(Expense.user_id == user_id)
    if benefit_id is not None:
        statement = statement.where(Expense.benefit_id == benefit_id)
    return list(db.execute(statement).all())
