from __future__ import annotations

from datetime import UTC, datetime
from typing import Any

from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.core.errors import NotFoundError
from app.models import AuditLog, User
from app.schemas.audit import AuditLogFilter, AuditLogResponse


class AuditAction:
    CREATE = "CREATE"
    UPDATE = "UPDATE"
    DELETE = "DELETE"
    DEACTIVATE = "DEACTIVATE"
    REACTIVATE = "REACTIVATE"
    APPROVE = "APPROVE"
    REJECT = "REJECT"


def log_audit(
    db: Session,
    actor_id: int,
    entity_type: str,
    entity_id: int,
    action: str,
    before: dict[str, Any] | None,
    after: dict[str, Any] | None,
) -> AuditLog:
    detail = {"before": before, "after": after}
    audit_log = AuditLog(
        actor_id=actor_id,
        entity_type=entity_type,
        entity_id=entity_id,
        action=action,
        detail=detail,
    )
    db.add(audit_log)
    return audit_log


def audit_user_create(db: Session, actor_id: int, user: User) -> AuditLog:
    after = {
        "id": user.id,
        "email": user.email,
        "full_name": user.full_name,
        "role": user.role,
        "department_id": user.department_id,
        "is_active": user.is_active,
    }
    return log_audit(db, actor_id, "User", user.id, AuditAction.CREATE, None, after)


def audit_user_update(
    db: Session, actor_id: int, user: User, before_data: dict[str, Any]
) -> AuditLog:
    after = {
        "id": user.id,
        "email": user.email,
        "full_name": user.full_name,
        "role": user.role,
        "department_id": user.department_id,
        "is_active": user.is_active,
    }
    return log_audit(db, actor_id, "User", user.id, AuditAction.UPDATE, before_data, after)


def audit_user_deactivate(db: Session, actor_id: int, user: User) -> AuditLog:
    before = {
        "is_active": True,
        "deactivated_at": None,
    }
    after = {
        "is_active": False,
        "deactivated_at": datetime.now(UTC).isoformat(),
    }
    return log_audit(db, actor_id, "User", user.id, AuditAction.DEACTIVATE, before, after)


def audit_user_reactivate(db: Session, actor_id: int, user: User) -> AuditLog:
    before = {
        "is_active": False,
        "deactivated_at": user.deactivated_at.isoformat() if user.deactivated_at else None,
    }
    after = {
        "is_active": True,
        "deactivated_at": None,
    }
    return log_audit(db, actor_id, "User", user.id, AuditAction.REACTIVATE, before, after)


def audit_department_create(db: Session, actor_id: int, department) -> AuditLog:
    after = {
        "id": department.id,
        "name": department.name,
        "currency": department.currency,
        "is_active": department.is_active,
    }
    return log_audit(db, actor_id, "Department", department.id, AuditAction.CREATE, None, after)


def audit_department_update(
    db: Session, actor_id: int, department, before_data: dict[str, Any]
) -> AuditLog:
    after = {
        "id": department.id,
        "name": department.name,
        "currency": department.currency,
        "is_active": department.is_active,
    }
    return log_audit(
        db,
        actor_id,
        "Department",
        department.id,
        AuditAction.UPDATE,
        before_data,
        after,
    )


def audit_department_deactivate(db: Session, actor_id: int, department) -> AuditLog:
    return log_audit(
        db,
        actor_id,
        "Department",
        department.id,
        AuditAction.DEACTIVATE,
        {"is_active": True},
        {"is_active": False},
    )


def audit_department_reactivate(db: Session, actor_id: int, department) -> AuditLog:
    return log_audit(
        db,
        actor_id,
        "Department",
        department.id,
        AuditAction.REACTIVATE,
        {"is_active": False},
        {"is_active": True},
    )


def audit_global_budget_create(db: Session, actor_id: int, budget) -> AuditLog:
    after = {
        "id": budget.id,
        "period": budget.period.isoformat(),
        "amount": str(budget.amount),
    }
    return log_audit(db, actor_id, "GlobalBudget", budget.id, AuditAction.CREATE, None, after)


def audit_global_budget_update(
    db: Session, actor_id: int, budget, before_data: dict[str, Any]
) -> AuditLog:
    after = {
        "id": budget.id,
        "period": budget.period.isoformat(),
        "amount": str(budget.amount),
    }
    return log_audit(
        db,
        actor_id,
        "GlobalBudget",
        budget.id,
        AuditAction.UPDATE,
        before_data,
        after,
    )


def audit_department_budget_create(db: Session, actor_id: int, budget) -> AuditLog:
    after = {
        "id": budget.id,
        "global_budget_id": budget.global_budget_id,
        "department_id": budget.department_id,
        "amount": str(budget.amount),
    }
    return log_audit(db, actor_id, "DepartmentBudget", budget.id, AuditAction.CREATE, None, after)


def audit_department_budget_update(
    db: Session, actor_id: int, budget, before_data: dict[str, Any]
) -> AuditLog:
    after = {
        "id": budget.id,
        "global_budget_id": budget.global_budget_id,
        "department_id": budget.department_id,
        "amount": str(budget.amount),
    }
    return log_audit(
        db,
        actor_id,
        "DepartmentBudget",
        budget.id,
        AuditAction.UPDATE,
        before_data,
        after,
    )


def audit_benefit_reference_update(
    db: Session,
    actor_id: int,
    department_budget_id: int,
    before_refs: list[dict],
    after_refs: list[dict],
) -> AuditLog:
    before = {"references": before_refs}
    after = {"references": after_refs}
    return log_audit(
        db,
        actor_id,
        "BenefitBudgetReference",
        department_budget_id,
        AuditAction.UPDATE,
        before,
        after,
    )


def get_audit_logs(db: Session, filters: AuditLogFilter) -> tuple[list[AuditLogResponse], int]:
    statement = select(AuditLog, User.full_name.label("actor_full_name")).join(
        User, AuditLog.actor_id == User.id
    )

    if filters.entity_type:
        statement = statement.where(AuditLog.entity_type == filters.entity_type)
    if filters.action:
        statement = statement.where(AuditLog.action == filters.action)
    if filters.actor_id:
        statement = statement.where(AuditLog.actor_id == filters.actor_id)
    if filters.date_from:
        statement = statement.where(AuditLog.created_at >= filters.date_from)
    if filters.date_to:
        statement = statement.where(AuditLog.created_at <= filters.date_to)

    # Total count
    count_statement = select(AuditLog.id)
    if filters.entity_type:
        count_statement = count_statement.where(AuditLog.entity_type == filters.entity_type)
    if filters.action:
        count_statement = count_statement.where(AuditLog.action == filters.action)
    if filters.actor_id:
        count_statement = count_statement.where(AuditLog.actor_id == filters.actor_id)
    if filters.date_from:
        count_statement = count_statement.where(AuditLog.created_at >= filters.date_from)
    if filters.date_to:
        count_statement = count_statement.where(AuditLog.created_at <= filters.date_to)

    total = len(db.execute(count_statement).all())

    statement = statement.order_by(desc(AuditLog.created_at))

    if filters.page and filters.size:
        offset = (filters.page - 1) * filters.size
        statement = statement.offset(offset).limit(filters.size)

    rows = db.execute(statement).all()

    return [
        AuditLogResponse(
            id=row.AuditLog.id,
            actor_id=row.AuditLog.actor_id,
            actor_full_name=row.actor_full_name,
            entity_type=row.AuditLog.entity_type,
            entity_id=row.AuditLog.entity_id,
            action=row.AuditLog.action,
            detail=row.AuditLog.detail,
            created_at=row.AuditLog.created_at,
        )
        for row in rows
    ], total


def get_audit_log(db: Session, audit_log_id: int) -> AuditLogResponse:
    row = db.execute(
        select(AuditLog, User.full_name.label("actor_full_name"))
        .join(User, AuditLog.actor_id == User.id)
        .where(AuditLog.id == audit_log_id)
    ).first()

    if row is None:
        raise NotFoundError("El registro de auditoría no existe")

    return AuditLogResponse(
        id=row.AuditLog.id,
        actor_id=row.AuditLog.actor_id,
        actor_full_name=row.actor_full_name,
        entity_type=row.AuditLog.entity_type,
        entity_id=row.AuditLog.entity_id,
        action=row.AuditLog.action,
        detail=row.AuditLog.detail,
        created_at=row.AuditLog.created_at,
    )
