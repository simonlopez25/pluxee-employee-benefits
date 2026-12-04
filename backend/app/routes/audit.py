from __future__ import annotations

from datetime import datetime
from typing import Annotated

from fastapi import APIRouter, Depends, Path, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import require_admin
from app.routes._responses import error_not_found
from app.schemas.audit import (
    AuditLogFilter,
    AuditLogListResponse,
    AuditLogResponse,
)
from app.services import audit_service

router = APIRouter(tags=["audit"])

_ERROR_NOT_FOUND = error_not_found(
    "404 - Registro de auditoría no encontrado",
    "El registro de auditoría no existe",
)


@router.get(
    "/audit-logs",
    response_model=AuditLogListResponse,
    summary="Lista logs de auditoría con filtros",
)
def list_audit_logs(
    entity_type: Annotated[
        str | None,
        Query(description="Tipo de entidad (User, Department, GlobalBudget, etc.)"),
    ] = None,
    action: Annotated[
        str | None,
        Query(
            description="Acción (CREATE, UPDATE, DELETE, DEACTIVATE, REACTIVATE, "
            "APPROVE, REJECT)"
        ),
    ] = None,
    actor_id: Annotated[int | None, Query(description="Id del actor")] = None,
    date_from: Annotated[datetime | None, Query(description="Fecha desde (ISO 8601)")] = None,
    date_to: Annotated[datetime | None, Query(description="Fecha hasta (ISO 8601)")] = None,
    page: Annotated[int, Query(ge=1, description="Página")] = 1,
    size: Annotated[int, Query(ge=1, le=100, description="Tamaño de página")] = 20,
    _: object = Depends(require_admin),
    db: Session = Depends(get_db),
) -> AuditLogListResponse:
    filters = AuditLogFilter(
        entity_type=entity_type,
        action=action,
        actor_id=actor_id,
        date_from=date_from,
        date_to=date_to,
        page=page,
        size=size,
    )
    items, total = audit_service.get_audit_logs(db, filters)
    return AuditLogListResponse(items=items, total=total, page=page, size=size)


@router.get(
    "/audit-logs/{audit_log_id}",
    response_model=AuditLogResponse,
    summary="Detalle de un log de auditoría",
    responses={404: _ERROR_NOT_FOUND},
)
def get_audit_log(
    audit_log_id: Annotated[int, Path(description="Id del registro de auditoría", ge=1)],
    _: object = Depends(require_admin),
    db: Session = Depends(get_db),
) -> AuditLogResponse:
    return audit_service.get_audit_log(db, audit_log_id)
