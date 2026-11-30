from __future__ import annotations

from typing import Any, TypeVar

from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from sqlalchemy.sql import ColumnElement

from app.core.errors import ConflictError

RecordT = TypeVar("RecordT")


def save_or_conflict(db: Session, record: RecordT, *, message: str) -> RecordT:
    db.add(record)
    try:
        db.commit()
    except IntegrityError as error:
        db.rollback()
        raise ConflictError(message) from error
    db.refresh(record)
    return record


def ensure_name_is_available(
    db: Session,
    model: type[Any],
    name: str,
    *,
    message: str,
    exclude_id: int | None = None,
    extra_filters: tuple[ColumnElement[bool], ...] = (),
) -> None:
    conditions: list[ColumnElement[bool]] = [
        func.lower(model.name) == name.strip().lower(),
        *extra_filters,
    ]
    if exclude_id is not None:
        conditions.append(model.id != exclude_id)

    if db.scalar(select(model.id).where(*conditions)) is not None:
        raise ConflictError(message)
