from __future__ import annotations

from datetime import date
from decimal import Decimal
from typing import Annotated

from fastapi import APIRouter, Depends, File, Form, UploadFile, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.schemas.expense import ExpenseResponse
from app.services import expense_service

router = APIRouter(tags=["expenses"])

_ERROR_VALIDATION = {
    "description": (
        "400 - Importe inválido, fecha fuera del mes en curso, "
        "saldo insuficiente o justificante no admitido"
    ),
    "content": {
        "application/json": {
            "example": {
                "error": {
                    "code": "validation_error",
                    "message": "No tienes saldo restante",
                }
            }
        }
    },
}
_ERROR_NOT_FOUND = {
    "description": "404 - Beneficio no encontrado",
    "content": {
        "application/json": {
            "example": {
                "error": {"code": "not_found", "message": "Beneficio no encontrado"}
            }
        }
    },
}

BenefitIdForm = Annotated[int, Form(description="Beneficio elegido, nunca el paquete")]
AmountForm = Annotated[Decimal, Form(description="Importe del gasto")]
ExpenseDateForm = Annotated[date, Form(description="Fecha del gasto")]
DescriptionForm = Annotated[str, Form(max_length=200, description="Comercio donde se realizó")]
ReceiptsFiles = Annotated[
    list[UploadFile], File(description="Justificantes PDF, PNG o JPEG")
]


@router.post(
    "/expenses",
    response_model=ExpenseResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Registra un gasto con justificante",
    responses={400: _ERROR_VALIDATION, 404: _ERROR_NOT_FOUND},
)
async def create_expense(
    benefit_id: BenefitIdForm,
    amount: AmountForm,
    expense_date: ExpenseDateForm,
    description: DescriptionForm,
    files: ReceiptsFiles,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ExpenseResponse:
    return await expense_service.create_expense(
        db,
        user_id=user.id,
        benefit_id=benefit_id,
        amount=amount,
        expense_date=expense_date,
        description=description,
        files=files,
    )
