from __future__ import annotations

import os
import uuid
from datetime import date
from decimal import Decimal
from typing import Annotated

from fastapi import APIRouter, Depends, File, Form, Path, Query, UploadFile, status
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.core.security import get_current_user, require_admin
from app.models.attachment import Attachment
from app.models.user import User
from app.routes._responses import error_not_found, error_validation
from app.schemas.expense import (
    ExpenseApprove,
    ExpenseCreate,
    ExpenseDetailResponse,
    ExpenseHistoryResponse,
    ExpenseListResponse,
    ExpenseReject,
    ExpenseResponse,
    ExpenseUpdate,
)
from app.services import expense_service

router = APIRouter(tags=["expenses"])

_ERROR_NOT_FOUND = error_not_found("404 - Gasto no encontrado", "El gasto no existe")
_ERROR_VALIDATION = error_validation(loc=["body", "amount"], msg="amount debe ser mayor a 0")

ExpenseIdPath = Annotated[int, Path(description="Id del gasto", ge=1)]


@router.post(
    "/expenses",
    response_model=ExpenseResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Crea un gasto (empleado) con adjuntos opcionales",
    responses={422: _ERROR_VALIDATION},
)
async def create_expense(
    benefit_id: Annotated[int, Form(description="Id del beneficio")],
    amount: Annotated[str, Form(description="Importe del gasto")],
    expense_date: Annotated[str, Form(description="Fecha del gasto (YYYY-MM-DD)")],
    description: Annotated[
        str,
        Form(description="Descripcion del gasto", min_length=1, max_length=200),
    ],
    files: Annotated[list[UploadFile] | None, File(description="Archivos adjuntos")] = None,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ExpenseResponse:
    payload = ExpenseCreate(
        benefit_id=benefit_id,
        amount=Decimal(amount),
        expense_date=date.fromisoformat(expense_date),
        description=description,
    )

    expense = expense_service.create_expense(db, payload, user.id)

    if files:
        upload_dir = settings.upload_dir
        os.makedirs(upload_dir, exist_ok=True)

        for file in files:
            if file.filename:
                ext = os.path.splitext(file.filename)[1]
                storage_name = f"{uuid.uuid4()}{ext}"
                storage_path = os.path.join(upload_dir, storage_name)

                content = await file.read()
                with open(storage_path, "wb") as f:
                    f.write(content)

                attachment = Attachment(
                    expense_id=expense.id,
                    storage_path=storage_path,
                    original_name=file.filename,
                    mime_type=file.content_type or "application/octet-stream",
                )
                db.add(attachment)

        db.commit()
        db.refresh(expense)

    return expense_service.get_expense(db, expense.id, user)


@router.get(
    "/expenses",
    response_model=list[ExpenseListResponse],
    summary="Lista gastos (admin ve todos, empleado ve los suyos)",
)
def list_expenses(
    status_filter: Annotated[
        str | None,
        Query(description="Filtrar por estado: PENDING, APPROVED, REJECTED"),
    ] = None,
    user_id_filter: Annotated[
        int | None,
        Query(description="Filtrar por usuario (solo admin)"),
    ] = None,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[ExpenseListResponse]:
    return expense_service.list_expenses(
        db,
        user,
        status_filter=status_filter,
        user_id_filter=user_id_filter,
    )


@router.get(
    "/expenses/{expense_id}",
    response_model=ExpenseDetailResponse,
    summary="Obtiene el detalle de un gasto",
    responses={404: _ERROR_NOT_FOUND, 403: {"description": "No autorizado"}},
)
def get_expense(
    expense_id: ExpenseIdPath,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ExpenseDetailResponse:
    return expense_service.get_expense(db, expense_id, user)


@router.patch(
    "/expenses/{expense_id}",
    response_model=ExpenseResponse,
    summary="Actualiza un gasto en estado PENDING (propietario)",
    responses={
        404: _ERROR_NOT_FOUND,
        403: {"description": "No autorizado"},
        422: _ERROR_VALIDATION,
    },
)
def update_expense(
    expense_id: ExpenseIdPath,
    payload: ExpenseUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ExpenseResponse:
    return expense_service.update_expense(db, expense_id, user, payload)


@router.patch(
    "/expenses/{expense_id}/approve",
    response_model=ExpenseResponse,
    status_code=status.HTTP_200_OK,
    summary="Aprueba un gasto (admin)",
    responses={404: _ERROR_NOT_FOUND, 400: {"description": "Ya revisado"}},
)
def approve_expense(
    expense_id: ExpenseIdPath,
    payload: ExpenseApprove,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> ExpenseResponse:
    return expense_service.approve_expense(db, expense_id, admin, payload.reason)


@router.patch(
    "/expenses/{expense_id}/reject",
    response_model=ExpenseResponse,
    status_code=status.HTTP_200_OK,
    summary="Rechaza un gasto (admin)",
    responses={404: _ERROR_NOT_FOUND, 400: {"description": "Ya revisado / motivo requerido"}},
)
def reject_expense(
    expense_id: ExpenseIdPath,
    payload: ExpenseReject,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> ExpenseResponse:
    return expense_service.reject_expense(db, expense_id, admin, payload)


@router.get(
    "/expenses/{expense_id}/history",
    response_model=list[ExpenseHistoryResponse],
    summary="Historial de estados de un gasto",
    responses={404: _ERROR_NOT_FOUND},
)
def get_expense_history(
    expense_id: ExpenseIdPath,
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> list[ExpenseHistoryResponse]:
    return expense_service.get_expense_history(db, expense_id)
