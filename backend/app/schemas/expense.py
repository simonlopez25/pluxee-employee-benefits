from __future__ import annotations

from datetime import date, datetime
from decimal import Decimal
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, StringConstraints


class ExpenseUpdate(BaseModel):
    benefit_id: int | None = None
    amount: Annotated[Decimal, Field(gt=0, max_digits=12, decimal_places=2)] | None = None
    expense_date: date | None = None
    description: Annotated[str, StringConstraints(min_length=1, max_length=200)] | None = None


class ExpenseApprove(BaseModel):
    reason: Annotated[str, StringConstraints(max_length=500)] | None = None


class ExpenseReject(BaseModel):
    reason: Annotated[str, StringConstraints(min_length=1, max_length=500)]


class AttachmentResponse(BaseModel):
    model_config = ConfigDict(
        from_attributes=True,
        json_schema_extra={
            "example": {
                "id": 1,
                "original_name": "ticket_restaurante.pdf",
                "mime_type": "application/pdf",
                "uploaded_at": "2026-11-20T13:45:00+00:00",
            }
        },
    )

    id: int = Field(description="Identificador único del justificante")
    original_name: str = Field(description="Nombre original del fichero subido")
    mime_type: str = Field(
        description="Tipo del fichero (application/pdf, image/png o image/jpeg)"
    )
    uploaded_at: datetime = Field(description="Momento en que se subió")


class ExpenseResponse(BaseModel):
    model_config = ConfigDict(
        from_attributes=True,
        json_schema_extra={
            "example": {
                "id": 1,
                "user_id": 2,
                "benefit_id": 1,
                "amount": "10.00",
                "expense_date": "2026-11-20",
                "description": "Restaurante La Plaza",
                "status": "PENDING",
                "created_at": "2026-11-20T13:45:00+00:00",
                "attachments": [
                    {
                        "id": 1,
                        "original_name": "ticket_restaurante.pdf",
                        "mime_type": "application/pdf",
                        "uploaded_at": "2026-11-20T13:45:00+00:00",
                    }
                ],
            }
        },
    )

    id: int = Field(description="Identificador único del gasto")
    user_id: int = Field(description="Identificador del empleado")
    benefit_id: int = Field(description="Beneficio elegido (nunca el paquete)")
    amount: Decimal = Field(description="Importe del gasto")
    expense_date: date = Field(description="Fecha en la que se gastó")
    description: str = Field(max_length=200, description="Comercio donde se realizó el gasto")
    status: str = Field(description="PENDING, APPROVED o REJECTED")
    rejection_reason: str | None = None
    reviewed_by_id: int | None = None
    reviewed_at: datetime | None = None
    created_at: datetime = Field(description="Momento en que se registró")
    attachments: list[AttachmentResponse] = Field(
        default_factory=list,
        description="Justificantes adjuntos al gasto",
    )


class ExpenseHistoryItemResponse(BaseModel):
    model_config = ConfigDict(
        from_attributes=True,
        json_schema_extra={
            "example": {
                "id": 1,
                "benefit_id": 1,
                "benefit_name": "Comida",
                "amount": "10.00",
                "expense_date": "2026-11-20",
                "description": "Restaurante La Plaza",
                "status": "REJECTED",
                "rejection_reason": "Ticket ilegible",
                "created_at": "2026-11-20T13:45:00+00:00",
            }
        },
    )

    id: int = Field(description="Identificador único del gasto")
    benefit_id: int = Field(description="Beneficio elegido (nunca el paquete)")
    benefit_name: str = Field(description="Nombre del beneficio")
    amount: Decimal = Field(description="Importe del gasto")
    expense_date: date = Field(description="Fecha en la que se gastó")
    description: str = Field(max_length=200, description="Comercio donde se realizó el gasto")
    status: str = Field(description="PENDING, APPROVED o REJECTED")
    rejection_reason: str | None = Field(
        default=None, description="Motivo del rechazo si la RR. HH. lo denegó"
    )
    created_at: datetime = Field(description="Momento en que se registró")


class ExpenseHistoryListResponse(BaseModel):
    items: list[ExpenseHistoryItemResponse]
    total: int
    page: int
    size: int


class ExpenseDetailResponse(ExpenseResponse):
    benefit_name: str
    user_full_name: str
    reviewed_by_name: str | None = None


class ExpenseHistoryResponse(BaseModel):
    id: int
    expense_id: int
    actor_id: int
    previous_status: str | None
    new_status: str
    reason: str | None = None
    created_at: datetime
    actor_full_name: str
    actor_role: str | None = Field(
        default=None,
        description="Rol de quien realizó la acción: ADMIN o EMPLOYEE",
    )

    model_config = ConfigDict(from_attributes=True)


class ExpenseListResponse(BaseModel):
    id: int
    user_id: int
    user_full_name: str
    benefit_id: int
    benefit_name: str
    amount: Decimal
    expense_date: date
    description: str
    status: str
    rejection_reason: str | None = None
    reviewed_by_id: int | None = None
    reviewed_at: datetime | None = None
    created_at: datetime


class ExpenseListPageResponse(BaseModel):
    items: list[ExpenseListResponse]
    total: int
    page: int
    size: int
    counts: dict[str, int] = Field(
        default_factory=dict,
        description="Gastos por estado (PENDING, APPROVED, REJECTED, ALL) con los filtros",
    )
