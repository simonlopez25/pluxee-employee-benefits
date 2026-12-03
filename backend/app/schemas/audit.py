from __future__ import annotations

from datetime import datetime
from typing import Annotated, Any

from pydantic import BaseModel, Field, StringConstraints


class AuditLogFilter(BaseModel):
    entity_type: Annotated[str, StringConstraints(max_length=50)] | None = None
    action: Annotated[str, StringConstraints(max_length=30)] | None = None
    actor_id: int | None = None
    date_from: datetime | None = None
    date_to: datetime | None = None
    page: int = Field(default=1, ge=1)
    size: int = Field(default=20, ge=1, le=100)


class AuditLogResponse(BaseModel):
    id: int
    actor_id: int
    actor_full_name: str
    entity_type: str
    entity_id: int
    action: str
    detail: dict[str, Any]
    created_at: datetime

    class Config:
        from_attributes = True


class AuditLogListResponse(BaseModel):
    items: list[AuditLogResponse]
    total: int
    page: int
    size: int
