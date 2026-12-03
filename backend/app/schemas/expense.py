from __future__ import annotations

from datetime import date, datetime
from decimal import Decimal
from typing import Annotated

from pydantic import BaseModel, Field, StringConstraints


class ExpenseBase(BaseModel):
    benefit_id: int
    amount: Annotated[Decimal, Field(gt=0, max_digits=12, decimal_places=2)]
    expense_date: date
    description: Annotated[str, StringConstraints(min_length=1, max_length=200)]


class ExpenseCreate(ExpenseBase):
    pass


class ExpenseUpdate(BaseModel):
    benefit_id: int | None = None
    amount: Annotated[Decimal, Field(gt=0, max_digits=12, decimal_places=2)] | None = None
    expense_date: date | None = None
    description: Annotated[str, StringConstraints(min_length=1, max_length=200)] | None = None


class ExpenseApprove(BaseModel):
    reason: Annotated[str, StringConstraints(max_length=500)] | None = None


class ExpenseReject(BaseModel):
    reason: Annotated[str, StringConstraints(min_length=1, max_length=500)]


class ExpenseResponse(BaseModel):
    id: int
    user_id: int
    benefit_id: int
    amount: Decimal
    expense_date: date
    description: str
    status: str
    rejection_reason: str | None = None
    reviewed_by_id: int | None = None
    reviewed_at: datetime | None = None
    created_at: datetime

    class Config:
        from_attributes = True


class ExpenseDetailResponse(ExpenseResponse):
    benefit_name: str
    user_full_name: str
    reviewed_by_name: str | None = None


class ExpenseHistoryResponse(BaseModel):
    id: int
    expense_id: int
    actor_id: int
    previous_status: str
    new_status: str
    reason: str | None = None
    created_at: datetime
    actor_full_name: str

    class Config:
        from_attributes = True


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
