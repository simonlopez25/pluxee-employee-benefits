from __future__ import annotations

from datetime import date
from decimal import Decimal

from sqlalchemy.orm import Session

from app.core.constants import ExpenseStatus
from app.schemas.dashboard import (
    DashboardAssigned,
    DashboardBenefitConsumption,
    DashboardBudget,
    DashboardConsumed,
    DashboardDepartment,
    DashboardEmployees,
    DashboardPendingExpense,
    DashboardResponse,
)
from app.services import dashboard_queries
from app.services.budget_queries import first_day

ZERO = Decimal("0")
PENDING_PREVIEW_LIMIT = 5


def _percent(part: Decimal, total: Decimal) -> float:
    if total <= 0:
        return 0.0
    return round(float(part / total * 100), 2)


def _consumed(db: Session, period: date) -> DashboardConsumed:
    totals = dashboard_queries.consumption_by_status(db, period)
    approved, _ = totals.get(ExpenseStatus.APPROVED.value, (ZERO, 0))
    pending, pending_count = totals.get(ExpenseStatus.PENDING.value, (ZERO, 0))
    return DashboardConsumed(
        amount=approved + pending,
        approved_amount=approved,
        pending_amount=pending,
        pending_count=pending_count,
    )


def _by_benefit(db: Session, period: date) -> list[DashboardBenefitConsumption]:
    return [
        DashboardBenefitConsumption(
            benefit_id=row.benefit_id,
            benefit_name=row.benefit_name,
            amount=row.amount,
        )
        for row in dashboard_queries.consumption_by_benefit(db, period)
    ]


def _departments(db: Session, period: date) -> list[DashboardDepartment]:
    return [
        DashboardDepartment(
            department_id=row.department_id,
            department_name=row.department_name,
            currency=row.currency,
            allocated_amount=row.allocated_amount,
            consumed_amount=row.consumed_amount,
        )
        for row in dashboard_queries.department_budgets_with_consumption(db, period)
    ]


def _pending(db: Session) -> list[DashboardPendingExpense]:
    return [
        DashboardPendingExpense(
            expense_id=row.expense_id,
            description=row.description,
            employee_name=row.employee_name,
            benefit_name=row.benefit_name,
            amount=row.amount,
            expense_date=row.expense_date,
        )
        for row in dashboard_queries.pending_expenses(db, PENDING_PREVIEW_LIMIT)
    ]


def get_dashboard(db: Session, period: date | None = None) -> DashboardResponse:
    period = first_day(period or date.today())
    global_amount = dashboard_queries.global_budget_amount(db, period)
    budget_total = global_amount or ZERO
    assigned = dashboard_queries.assigned_amount(db)
    departments = _departments(db, period)
    return DashboardResponse(
        period=period,
        has_budget=global_amount is not None,
        employees=DashboardEmployees(
            with_package=dashboard_queries.employees_with_package_count(db),
            total=dashboard_queries.active_employees_count(db),
        ),
        budget=DashboardBudget(global_amount=budget_total, groups_count=len(departments)),
        departments=departments,
        assigned=DashboardAssigned(
            amount=assigned,
            percent_of_budget=_percent(assigned, budget_total),
        ),
        consumed=_consumed(db, period),
        by_benefit=_by_benefit(db, period),
        pending=_pending(db),
        pending_total_count=dashboard_queries.pending_total_count(db),
    )
