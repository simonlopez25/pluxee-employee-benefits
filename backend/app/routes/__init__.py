from __future__ import annotations

from fastapi import APIRouter

from app.core.config import settings
from app.routes import (
    audit,
    auth,
    balance,
    benefit,
    budget,
    dashboard,
    department,
    employee_assignment,
    expense,
    health,
    package,
    users,
)

api_router = APIRouter(prefix=settings.api_prefix)
api_router.include_router(auth.router)
api_router.include_router(balance.router)
api_router.include_router(benefit.router)
api_router.include_router(budget.router)
api_router.include_router(dashboard.router)
api_router.include_router(department.router)
api_router.include_router(employee_assignment.router)
api_router.include_router(expense.router)
api_router.include_router(audit.router)
api_router.include_router(health.router)
api_router.include_router(package.router)
api_router.include_router(users.router)
