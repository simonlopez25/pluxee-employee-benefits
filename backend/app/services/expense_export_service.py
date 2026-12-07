from __future__ import annotations

import csv
import io
from dataclasses import dataclass
from datetime import date, datetime
from decimal import Decimal

from sqlalchemy.engine import Row
from sqlalchemy.orm import Session

from app.core.constants import ExpenseStatus
from app.services import expense_export_queries
from app.services.budget_queries import first_day, month_range

BOM = "\ufeff"
DELIMITER = ";"
LINE_TERMINATOR = "\r\n"
FORMULA_PREFIXES = ("=", "+", "-", "@", "\t", "\r")

HEADERS = (
    "ID",
    "Fecha del gasto",
    "Empleado",
    "Email",
    "Grupo",
    "Beneficio",
    "Descripción",
    "Importe",
    "Divisa",
    "Estado",
    "Revisado por",
    "Fecha de revisión",
    "Motivo de denegación",
)

STATUS_LABELS = {
    ExpenseStatus.PENDING.value: "Pendiente",
    ExpenseStatus.APPROVED.value: "Aprobado",
    ExpenseStatus.REJECTED.value: "Denegado",
}


@dataclass(frozen=True)
class CsvFile:
    filename: str
    content: bytes


def _text(value: str | None) -> str:
    if not value:
        return ""
    if value.startswith(FORMULA_PREFIXES):
        return f"'{value}"
    return value


def _amount(value: Decimal) -> str:
    return f"{value:.2f}".replace(".", ",")


def _date(value: date | None) -> str:
    return value.strftime("%d/%m/%Y") if value else ""


def _review_date(value: datetime | None) -> str:
    return _date(value.date()) if value else ""


def _row(row: Row) -> list[str]:
    return [
        str(row.expense_id),
        _date(row.expense_date),
        _text(row.employee_name),
        _text(row.employee_email),
        _text(row.department_name),
        _text(row.benefit_name),
        _text(row.description),
        _amount(row.amount),
        row.currency,
        STATUS_LABELS[row.status],
        _text(row.reviewer_name),
        _review_date(row.reviewed_at),
        _text(row.rejection_reason),
    ]


def export_expenses_csv(
    db: Session,
    period: date | None = None,
    statuses: list[ExpenseStatus] | None = None,
    user_id: int | None = None,
    benefit_id: int | None = None,
) -> CsvFile:
    period = first_day(period or date.today())
    start, end = month_range(period)
    selected = statuses or [ExpenseStatus.APPROVED]
    rows = expense_export_queries.expenses_for_export(
        db,
        start,
        end,
        [status.value for status in selected],
        user_id,
        benefit_id,
    )
    buffer = io.StringIO()
    writer = csv.writer(buffer, delimiter=DELIMITER, lineterminator=LINE_TERMINATOR)
    writer.writerow(HEADERS)
    writer.writerows(_row(row) for row in rows)
    return CsvFile(
        filename=f"gastos_{period:%Y-%m}.csv",
        content=(BOM + buffer.getvalue()).encode("utf-8"),
    )
