from __future__ import annotations

from datetime import date
from typing import Annotated

from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy.orm import Session

from app.core.constants import ExpenseStatus
from app.core.database import get_db
from app.core.security import require_admin
from app.routes._responses import error_validation
from app.schemas.dashboard import DashboardResponse
from app.services import dashboard_service, expense_export_service

router = APIRouter(tags=["dashboard"])

_ERROR_VALIDATION = error_validation(
    loc=["query", "period"],
    msg="Input should be a valid date",
)

PeriodQuery = Annotated[
    date | None,
    Query(description="Mes a consultar (cualquier día del mes). Por defecto, el mes actual."),
]
StatusQuery = Annotated[
    list[ExpenseStatus] | None,
    Query(description="Estados a incluir. Por defecto, solo APPROVED."),
]
UserIdQuery = Annotated[int | None, Query(ge=1, description="Filtrar por empleado")]
BenefitIdQuery = Annotated[int | None, Query(ge=1, description="Filtrar por beneficio")]


@router.get(
    "/dashboard",
    response_model=DashboardResponse,
    summary="Resumen del dashboard de administración",
    responses={422: _ERROR_VALIDATION},
)
def get_dashboard(
    period: PeriodQuery = None,
    db: Session = Depends(get_db),
    _=Depends(require_admin),
) -> DashboardResponse:
    return dashboard_service.get_dashboard(db, period)


@router.get(
    "/dashboard/expenses/export",
    response_class=Response,
    summary="Exportar gastos a CSV compatible con Excel",
    description=(
            "Incluye los gastos cuya fecha de gasto (expense_date) cae dentro del mes indicado, "
            "no la fecha de aprobación. Por defecto, solo los aprobados."
    ),
    responses={200: {"content": {"text/csv": {}}}, 422: _ERROR_VALIDATION},
)
def export_expenses(
    period: PeriodQuery = None,
    status: StatusQuery = None,
    user_id: UserIdQuery = None,
    benefit_id: BenefitIdQuery = None,
    db: Session = Depends(get_db),
    _=Depends(require_admin),
) -> Response:
    file = expense_export_service.export_expenses_csv(db, period, status, user_id, benefit_id)
    return Response(
        content=file.content,
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{file.filename}"'},
    )
