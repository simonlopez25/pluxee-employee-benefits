from __future__ import annotations

from datetime import date, datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class AttachmentResponse(BaseModel):
    """Justificante adjunto a un gasto."""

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
    """Gasto registrado, pendiente de revisión por RR.HH."""

    model_config = ConfigDict(
        from_attributes=True,
        json_schema_extra={
            "example": {
                "id": 1,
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
    benefit_id: int = Field(description="Beneficio elegido (nunca el paquete)")
    amount: Decimal = Field(description="Importe del gasto")
    expense_date: date = Field(description="Fecha en la que se gastó")
    description: str = Field(max_length=200, description="Comercio donde se realizó el gasto")
    status: str = Field(description="PENDING, APPROVED o REJECTED")
    created_at: datetime = Field(description="Momento en que se registró")
    attachments: list[AttachmentResponse] = Field(
        description="Justificantes adjuntos al gasto"
    )
    
class ExpenseHistoryItemResponse(BaseModel):
    """Fila del historial de gastos del empleado, sin justificantes."""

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
