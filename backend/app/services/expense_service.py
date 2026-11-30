from __future__ import annotations

from datetime import date
from decimal import ROUND_HALF_UP, Decimal

from fastapi import UploadFile
from sqlalchemy.orm import Session

from app.core.errors import NotFoundError, ValidationError
from app.models.attachment import Attachment
from app.models.benefit import Benefit
from app.models.expense import Expense
from app.schemas.expense import ExpenseResponse
from app.services import expense_storage

CENT = Decimal("0.01")
BENEFIT_NOT_FOUND = "Beneficio no encontrado"
BENEFIT_UNAVAILABLE = "Beneficio no disponible"
INVALID_AMOUNT = "El importe debe ser mayor que 0"
EMPTY_DESCRIPTION = "Indica el comercio donde realizaste el gasto"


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