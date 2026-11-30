from __future__ import annotations

from typing import Literal

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.errors import NotFoundError
from app.models.benefit import Benefit
from app.schemas.benefit import BenefitCreate, BenefitStatusUpdate, BenefitUpdate
from app.services._persistence import ensure_name_is_available, save_or_conflict

BENEFIT_NOT_FOUND = "Beneficio no encontrado"
NAME_ALREADY_EXISTS = "Ya existe un beneficio con ese nombre"


def list_benefits(
    db: Session,
    *,
    is_active: bool | None = None,
    is_basic: bool | None = None,
    order_by: Literal["id", "name"] = "id",
) -> list[Benefit]:
    statement = select(Benefit)

    if is_active is not None:
        statement = statement.where(Benefit.is_active == is_active)
    if is_basic is not None:
        statement = statement.where(Benefit.is_basic == is_basic)

    statement = statement.order_by(Benefit.id if order_by == "id" else Benefit.name)
    return list(db.scalars(statement).all())


def get_benefit(db: Session, benefit_id: int) -> Benefit:
    return _get_or_404(db, benefit_id)


def create_benefit(db: Session, payload: BenefitCreate) -> Benefit:
    ensure_name_is_available(db, Benefit, payload.name, message=NAME_ALREADY_EXISTS)

    benefit = Benefit(
        name=payload.name,
        description=payload.description or "",
        is_basic=payload.is_basic,
        is_active=payload.is_active,
    )
    return save_or_conflict(db, benefit, message=NAME_ALREADY_EXISTS)


def update_benefit(db: Session, benefit_id: int, payload: BenefitUpdate) -> Benefit:
    benefit = _get_or_404(db, benefit_id)

    if payload.name is not None:
        ensure_name_is_available(
            db,
            Benefit,
            payload.name,
            message=NAME_ALREADY_EXISTS,
            exclude_id=benefit.id,
        )
        benefit.name = payload.name
    if payload.description is not None:
        benefit.description = payload.description
    if payload.is_basic is not None:
        benefit.is_basic = payload.is_basic
    if payload.is_active is not None:
        benefit.is_active = payload.is_active

    return save_or_conflict(db, benefit, message=NAME_ALREADY_EXISTS)


def update_benefit_status(
    db: Session,
    benefit_id: int,
    payload: BenefitStatusUpdate,
) -> Benefit:
    benefit = _get_or_404(db, benefit_id)

    if payload.is_active is not None:
        benefit.is_active = payload.is_active
    if payload.is_basic is not None:
        benefit.is_basic = payload.is_basic

    return save_or_conflict(db, benefit, message=NAME_ALREADY_EXISTS)


def _get_or_404(db: Session, benefit_id: int) -> Benefit:
    benefit = db.get(Benefit, benefit_id)
    if benefit is None:
        raise NotFoundError(BENEFIT_NOT_FOUND)
    return benefit

