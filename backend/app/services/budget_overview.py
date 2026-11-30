from __future__ import annotations

from datetime import date
from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Department, DepartmentBudget, GlobalBudget
from app.schemas.budget import MonthlyBudgetOverview
from app.services.budget_queries import (
    benefit_references_by_budget,
    consumed_by_department,
    department_budget_response,
    first_day,
)

ZERO = Decimal("0")


def get_monthly_budget_overview(db: Session, period: date) -> MonthlyBudgetOverview:
    period = first_day(period)

    global_budget = db.scalar(select(GlobalBudget).where(GlobalBudget.period == period))
    if global_budget is None:
        return MonthlyBudgetOverview(
            period=period,
            total_amount=ZERO,
            allocated_to_departments=ZERO,
            unallocated_amount=ZERO,
            departments=[],
        )

    department_budgets = list(
        db.execute(
            select(DepartmentBudget)
            .join(Department, Department.id == DepartmentBudget.department_id)
            .where(DepartmentBudget.global_budget_id == global_budget.id)
            .order_by(Department.name)
        ).scalars().all()
    )

    allocated_total = sum((row.amount for row in department_budgets), ZERO)

    department_ids = [row.department_id for row in department_budgets]
    consumed_map = consumed_by_department(db, department_ids, period)
    references_map = benefit_references_by_budget(
        db, [row.id for row in department_budgets]
    )

    departments_by_id = {
        department.id: department
        for department in db.scalars(
            select(Department).where(Department.id.in_(department_ids))
        )
    }

    departments_detail = [
        department_budget_response(
            row,
            departments_by_id.get(row.department_id),
            period,
            consumed_map.get(row.department_id, ZERO),
            references_map.get(row.id, []),
        )
        for row in department_budgets
    ]

    return MonthlyBudgetOverview(
        period=global_budget.period,
        total_amount=global_budget.amount,
        allocated_to_departments=allocated_total,
        unallocated_amount=global_budget.amount - allocated_total,
        departments=departments_detail,
    )