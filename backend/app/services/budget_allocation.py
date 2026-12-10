from __future__ import annotations

from datetime import UTC, date, datetime
from decimal import Decimal

from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from app.core.errors import ConflictError, NotFoundError
from app.models import Department, DepartmentBudget, GlobalBudget
from app.schemas.budget import DepartmentBudgetResponse, GlobalBudgetResponse
from app.services.audit_service import (
    audit_benefit_reference_update,
    audit_department_budget_create,
    audit_department_budget_update,
    audit_global_budget_create,
    audit_global_budget_update,
)
from app.services.budget_queries import (
    department_budget_detail,
    first_day,
    global_budget_response,
)

ZERO = Decimal("0")


def upsert_global_budget(
    db: Session,
    period: date,
    total_amount: Decimal,
    actor_id: int | None = None,
) -> GlobalBudget:
    period = first_day(period)
    row = db.scalar(select(GlobalBudget).where(GlobalBudget.period == period))
    if row is None:
        row = GlobalBudget(
            period=period,
            amount=total_amount,
            updated_at=datetime.now(UTC),
        )
        db.add(row)
        db.commit()
        db.refresh(row)
        if actor_id is not None:
            audit_global_budget_create(db, actor_id, row)
            db.commit()
        return row

    before_data = {
        "id": row.id,
        "period": row.period.isoformat(),
        "amount": str(row.amount),
    }
    allocated = db.scalar(
        select(func.coalesce(func.sum(DepartmentBudget.amount), 0)).where(
            DepartmentBudget.global_budget_id == row.id
        )
    )
    allocated = allocated or ZERO
    if total_amount < allocated:
        raise ConflictError(
            f"No se puede reducir el presupuesto global a {total_amount}: "
            f"ya se repartieron {allocated} entre los departamentos de {period}. "
            f"Importe mínimo válido: {allocated}."
        )
    row.amount = total_amount
    row.updated_at = datetime.now(UTC)
    db.commit()
    db.refresh(row)
    if actor_id is not None:
        audit_global_budget_update(db, actor_id, row, before_data)
        db.commit()
    return row


def get_global_budget_response(db: Session, period: date) -> GlobalBudgetResponse | None:
    period = first_day(period)
    row = db.scalar(select(GlobalBudget).where(GlobalBudget.period == period))
    if row is None:
        return None
    return global_budget_response(db, row)


def upsert_department_budget(
    db: Session,
    department_id: int,
    period: date,
    allocated_amount: Decimal,
    actor_id: int | None = None,
) -> DepartmentBudget:
    period = first_day(period)

    department = db.get(Department, department_id)
    if department is None:
        raise NotFoundError(f"Departamento {department_id} no encontrado")
    if not department.is_active:
        raise ConflictError(f"El departamento {department_id} ({department.name}) no está activo")

    global_budget = db.scalar(select(GlobalBudget).where(GlobalBudget.period == period))
    if global_budget is None:
        raise ConflictError(
            f"No hay presupuesto global para el periodo {period} "
            f"(créalo primero antes de asignar presupuestos de departamento)"
        )

    allocated_by_others = db.scalar(
        select(func.coalesce(func.sum(DepartmentBudget.amount), 0)).where(
            DepartmentBudget.global_budget_id == global_budget.id,
            DepartmentBudget.department_id != department_id,
        )
    )
    allocated_by_others = allocated_by_others or ZERO

    new_total = allocated_by_others + allocated_amount
    if new_total > global_budget.amount:
        available = global_budget.amount - allocated_by_others
        raise ConflictError(
            f"El presupuesto de departamento de {allocated_amount} superaría el "
            f"presupuesto global ({global_budget.amount}) para {period}. "
            f"Importe disponible para repartir: {available}."
        )

    existing = db.scalar(
        select(DepartmentBudget).where(
            DepartmentBudget.global_budget_id == global_budget.id,
            DepartmentBudget.department_id == department_id,
        )
    )
    if existing is None:
        row = DepartmentBudget(
            global_budget_id=global_budget.id,
            department_id=department_id,
            amount=allocated_amount,
        )
        db.add(row)
        db.commit()
        db.refresh(row)
        if actor_id is not None:
            audit_department_budget_create(db, actor_id, row)
            db.commit()
    else:
        before_data = {
            "id": existing.id,
            "global_budget_id": existing.global_budget_id,
            "department_id": existing.department_id,
            "amount": str(existing.amount),
        }
        existing.amount = allocated_amount
        db.commit()
        db.refresh(existing)
        row = existing
        if actor_id is not None:
            audit_department_budget_update(db, actor_id, row, before_data)
            db.commit()
    return row


def get_department_budget(db: Session, department_id: int, period: date):
    period = first_day(period)
    global_budget = db.scalar(select(GlobalBudget).where(GlobalBudget.period == period))
    if global_budget is None:
        return None
    return db.scalar(
        select(DepartmentBudget).where(
            DepartmentBudget.global_budget_id == global_budget.id,
            DepartmentBudget.department_id == department_id,
        )
    )


def upsert_benefit_references(
    db: Session,
    department_id: int,
    period: date,
    references: list,
    actor_id: int | None = None,
) -> DepartmentBudgetResponse:
    from app.models import Benefit, BenefitBudgetReference

    period = first_day(period)

    department = db.get(Department, department_id)
    if department is None:
        raise NotFoundError(f"Departamento {department_id} no encontrado")

    global_budget = db.scalar(select(GlobalBudget).where(GlobalBudget.period == period))
    if global_budget is None:
        raise ConflictError(
            f"No hay presupuesto global para el periodo {period} "
            f"(créalo primero antes de añadir referencias de beneficios)"
        )

    department_budget = db.scalar(
        select(DepartmentBudget).where(
            DepartmentBudget.global_budget_id == global_budget.id,
            DepartmentBudget.department_id == department_id,
        )
    )
    if department_budget is None:
        raise ConflictError(
            f"No hay presupuesto de departamento para el departamento {department_id} "
            f"en el periodo {period} "
            f"(créalo primero antes de añadir referencias de beneficios)"
        )

    before_refs = []
    if actor_id is not None:
        current_refs = db.execute(
            select(BenefitBudgetReference).where(
                BenefitBudgetReference.department_budget_id == department_budget.id
            )
        ).scalars().all()
        before_refs = [
            {
                "benefit_id": ref.benefit_id,
                "indicative_amount": str(ref.indicative_amount),
            }
            for ref in current_refs
        ]

    for ref in references:
        if ref.indicative_amount < 0:
            raise ConflictError(
                f"El indicative_amount del beneficio {ref.benefit_id} no puede ser negativo"
            )

    db.execute(
        delete(BenefitBudgetReference).where(
            BenefitBudgetReference.department_budget_id == department_budget.id
        )
    )
    rows = []
    for ref in references:
        benefit = db.get(Benefit, ref.benefit_id)
        if benefit is None:
            raise NotFoundError(f"Beneficio {ref.benefit_id} no encontrado")
        row = BenefitBudgetReference(
            department_budget_id=department_budget.id,
            benefit_id=ref.benefit_id,
            indicative_amount=ref.indicative_amount,
        )
        db.add(row)
        rows.append(row)
    db.commit()
    for row in rows:
        db.refresh(row)

    if actor_id is not None:
        after_refs = [
            {
                "benefit_id": ref.benefit_id,
                "indicative_amount": str(ref.indicative_amount),
            }
            for ref in references
        ]
        audit_benefit_reference_update(db, actor_id, department_budget.id, before_refs, after_refs)
        db.commit()

    return department_budget_detail(db, department_budget)
