from __future__ import annotations

from datetime import date
from decimal import Decimal
from typing import Annotated, Literal
from unicodedata import normalize
from urllib.parse import quote

from fastapi import APIRouter, Depends, File, Form, Path, Query, Response, UploadFile, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user, require_admin
from app.models.user import User
from app.routes._responses import error_not_found, error_validation
from app.schemas.expense import (
    ExpenseApprove,
    ExpenseDetailResponse,
    ExpenseHistoryListResponse,
    ExpenseHistoryResponse,
    ExpenseListPageResponse,
    ExpenseReject,
    ExpenseResponse,
    ExpenseUpdate,
)
from app.services import expense_service

router = APIRouter(tags=["expenses"])

_ERROR_NOT_FOUND = error_not_found("404 - Gasto no encontrado", "El gasto no existe")
_ERROR_VALIDATION = error_validation(loc=["body", "amount"], msg="amount debe ser mayor a 0")
_ERROR_ATTACHMENT_NOT_FOUND = error_not_found(
    "404 - Gasto o justificante no encontrado",
    "El justificante no existe",
)
_ERROR_CREATE_VALIDATION = {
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
_ERROR_BENEFIT_NOT_FOUND = {
    "description": "404 - Beneficio no encontrado",
    "content": {
        "application/json": {
            "example": {
                "error": {"code": "not_found", "message": "Beneficio no encontrado"}
            }
        }
    },
}
_ERROR_DATE_RANGE = {
    "description": "400 - Rango de fechas invertido",
    "content": {
        "application/json": {
            "example": {
                "error": {
                    "code": "validation_error",
                    "message": "La fecha de inicio no puede ser posterior a la fecha final",
                }
            }
        }
    },
}

ExpenseIdPath = Annotated[int, Path(description="Id del gasto", ge=1)]
AttachmentIdPath = Annotated[int, Path(description="Id del justificante", ge=1)]
BenefitIdForm = Annotated[int, Form(description="Beneficio elegido, nunca el paquete")]
AmountForm = Annotated[Decimal, Form(description="Importe del gasto")]
ExpenseDateForm = Annotated[date, Form(description="Fecha del gasto")]
DescriptionForm = Annotated[str, Form(max_length=200, description="Comercio donde se realizó")]
ReceiptsFiles = Annotated[
    list[UploadFile], File(description="Justificantes PDF, PNG o JPEG")
]

StatusQuery = Annotated[
    Literal["PENDING", "APPROVED", "REJECTED"] | None,
    Query(alias="status", description="Estado del gasto"),
]
DateFromQuery = Annotated[date | None, Query(description="Fecha desde")]
DateToQuery = Annotated[date | None, Query(description="Fecha hasta")]


@router.post(
    "/expenses",
    response_model=ExpenseResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Registra un gasto con justificante",
    responses={400: _ERROR_CREATE_VALIDATION, 404: _ERROR_BENEFIT_NOT_FOUND},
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


@router.get(
    "/expenses/my-history",
    response_model=ExpenseHistoryListResponse,
    summary="Historial de gastos del empleado (paginado)",
    responses={400: _ERROR_DATE_RANGE},
)
def list_my_expenses(
    status_filter: StatusQuery = None,
    date_from: DateFromQuery = None,
    date_to: DateToQuery = None,
    page: Annotated[int, Query(ge=1, description="Página")] = 1,
    size: Annotated[int, Query(ge=1, le=100, description="Tamaño de página")] = 20,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ExpenseHistoryListResponse:
    return expense_service.list_my_expenses(
        db,
        user_id=user.id,
        status_filter=status_filter,
        date_from=date_from,
        date_to=date_to,
        page=page,
        size=size,
    )


@router.get(
    "/expenses",
    response_model=ExpenseListPageResponse,
    summary="Lista gastos paginada (admin ve todos, empleado ve los suyos)",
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
    page: Annotated[int, Query(ge=1, description="Página")] = 1,
    size: Annotated[int, Query(ge=1, le=100, description="Tamaño de página")] = 10,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ExpenseListPageResponse:
    return expense_service.list_expenses(
        db,
        user,
        status_filter=status_filter,
        user_id_filter=user_id_filter,
        page=page,
        size=size,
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


def _content_disposition(filename: str) -> str:
    ascii_name = normalize("NFKD", filename).encode("ascii", "ignore").decode("ascii")
    ascii_name = "".join(
        char for char in ascii_name if char.isprintable() and char not in '"\\'
    ).strip()
    disposition = "inline"
    if ascii_name:
        disposition += f'; filename="{ascii_name}"'
    return f"{disposition}; filename*=UTF-8''{quote(filename, safe='')}"


@router.get(
    "/expenses/{expense_id}/attachments/{attachment_id}",
    response_class=Response,
    summary="Descarga un justificante del gasto",
    responses={
        200: {
            "content": {"application/pdf": {}, "image/png": {}, "image/jpeg": {}},
            "headers": {
                "Content-Disposition": {
                    "description": "Nombre del justificante (RFC 6266)",
                    "schema": {"type": "string"},
                }
            },
        },
        403: {"description": "No autorizado"},
        404: _ERROR_ATTACHMENT_NOT_FOUND,
    },
)
def download_attachment(
    expense_id: ExpenseIdPath,
    attachment_id: AttachmentIdPath,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    attachment = expense_service.get_attachment(db, expense_id, attachment_id, user)
    return Response(
        content=attachment.content,
        media_type=attachment.mime_type,
        headers={"Content-Disposition": _content_disposition(attachment.original_name)},
    )
