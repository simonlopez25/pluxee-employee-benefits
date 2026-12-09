from __future__ import annotations

from datetime import date
from decimal import ROUND_HALF_UP, Decimal

from fastapi import UploadFile
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.errors import NotFoundError, ValidationError
from app.models.attachment import Attachment
from app.models.benefit import Benefit
from app.models.employee_assignment import EmployeeAssignment
from app.models.expense import Expense
from app.models.expense_allocation import ExpenseAllocation
from app.schemas.expense import ExpenseHistoryItemResponse, ExpenseResponse
from app.services import allocation, balance_service, expense_storage

ZERO = Decimal("0.00")
CENT = Decimal("0.01")
BENEFIT_NOT_FOUND = "Beneficio no encontrado"
BENEFIT_UNAVAILABLE = "Beneficio no disponible"
INVALID_AMOUNT = "El importe debe ser mayor que 0"
EMPTY_DESCRIPTION = "Indica el comercio donde realizaste el gasto"
NO_BALANCE = "No tienes saldo restante"
OUT_OF_PERIOD = "La fecha del gasto debe estar dentro del mes en curso"
INVALID_DATE_RANGE = "La fecha de inicio no puede ser posterior a la fecha final"

def _check_period(expense_date: date, period: date | None) -> None:
    if period is None:
        return
    if (expense_date.year, expense_date.month) != (period.year, period.month):
        raise ValidationError(OUT_OF_PERIOD)


def _assignments_by_package(
    db: Session, user_id: int, package_ids: list[int]
) -> dict[int, int]:
    if not package_ids:
        return {}
    rows = db.scalars(
        select(EmployeeAssignment).where(
            EmployeeAssignment.user_id == user_id,
            EmployeeAssignment.package_id.in_(package_ids),
            EmployeeAssignment.is_active.is_(True),
        )
    ).all()
    return {row.package_id: row.id for row in rows}


async def create_expense(
    db: Session,
    *,
    user_id: int,
    benefit_id: int,
    amount: Decimal,
    expense_date: date,
    description: str,
    files: list[UploadFile],
) -> ExpenseResponse:
    amount = amount.quantize(CENT, rounding=ROUND_HALF_UP)
    if amount <= 0:
        raise ValidationError(INVALID_AMOUNT)

    description = description.strip()
    if not description:
        raise ValidationError(EMPTY_DESCRIPTION)

    benefit = db.get(Benefit, benefit_id)
    if benefit is None:
        raise NotFoundError(BENEFIT_NOT_FOUND)
    if not benefit.is_active:
        raise ValidationError(BENEFIT_UNAVAILABLE)

    balance = balance_service.get_balance(db, user_id)
    _check_period(expense_date, balance.period)

    candidates = [
        package
        for package in balance.packages
        if any(item.benefit_id == benefit.id for item in package.benefits)
    ]
    assignment_ids = _assignments_by_package(
        db, user_id, [package.package_id for package in candidates]
    )
    packages = [
        package
        for package in candidates
        if package.package_id in assignment_ids and package.available > ZERO
    ]
    total = sum((package.available for package in packages), ZERO)
    if amount > total:
        raise ValidationError(NO_BALANCE)

    try:
        shares = allocation.split_expense(packages, amount)
    except ValueError as exc:
        # split_expense raises when the packages cannot cover the amount;
        # surface it as a 4xx validation error instead of an unhandled 500.
        raise ValidationError(str(exc)) from exc

    stored = await expense_storage.store(files, date.today())
    try:
        expense = Expense(
            user_id=user_id,
            benefit_id=benefit.id,
            amount=amount,
            expense_date=expense_date,
            description=description,
        )
        db.add(expense)
        db.flush()
        attachments = [
            Attachment(
                expense_id=expense.id,
                storage_path=item.storage_path,
                original_name=item.original_name,
                mime_type=item.mime_type,
            )
            for item in stored
        ]
        db.add_all(attachments)
        db.add_all(
            [
                ExpenseAllocation(
                    expense_id=expense.id,
                    employee_assignment_id=assignment_ids[package_id],
                    package_id=package_id,
                    benefit_id=benefit.id,
                    amount=share,
                )
                for package_id, share in shares
            ]
        )
        db.commit()
    except Exception:
        expense_storage.remove(stored)
        db.rollback()
        raise

    return ExpenseResponse(
        id=expense.id,
        benefit_id=expense.benefit_id,
        amount=expense.amount,
        expense_date=expense.expense_date,
        description=expense.description,
        status=expense.status,
        created_at=expense.created_at,
        attachments=attachments,
    )
    
def list_my_expenses(
    db: Session,
    *,
    user_id: int,
    status_filter: str | None = None,
    date_from: date | None = None,
    date_to: date | None = None,
) -> list[ExpenseHistoryItemResponse]:
    if date_from is not None and date_to is not None and date_from > date_to:
        raise ValidationError(INVALID_DATE_RANGE)

    statement = (
        select(Expense, Benefit.name.label("benefit_name"))
        .join(Benefit, Benefit.id == Expense.benefit_id)
        .where(Expense.user_id == user_id)
    )
    if status_filter is not None:
        statement = statement.where(Expense.status == status_filter)
    if date_from is not None:
        statement = statement.where(Expense.expense_date >= date_from)
    if date_to is not None:
        statement = statement.where(Expense.expense_date <= date_to)
    statement = statement.order_by(Expense.expense_date.desc(), Expense.id.desc())

    return [
        ExpenseHistoryItemResponse(
            id=expense.id,
            benefit_id=expense.benefit_id,
            benefit_name=benefit_name,
            amount=expense.amount,
            expense_date=expense.expense_date,
            description=expense.description,
            status=expense.status,
            rejection_reason=expense.rejection_reason,
            created_at=expense.created_at,
        )
        for expense, benefit_name in db.execute(statement)
    ]  
    
    
