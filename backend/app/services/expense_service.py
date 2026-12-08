from __future__ import annotations

from datetime import UTC, date, datetime
from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.constants import UserRole
from app.core.errors import AppError, NotFoundError
from app.models import (
    Attachment,
    Benefit,
    EmployeeAssignment,
    Expense,
    ExpenseAllocation,
    ExpenseHistory,
    PackageBenefit,
    User,
)
from app.schemas.expense import (
    ExpenseCreate,
    ExpenseDetailResponse,
    ExpenseHistoryResponse,
    ExpenseListResponse,
    ExpenseReject,
    ExpenseResponse,
    ExpenseUpdate,
)

EXPENSE_NOT_FOUND = "El gasto no existe"
BENEFIT_NOT_FOUND = "El beneficio no existe"
BENEFIT_INACTIVE = "El beneficio no estÃ¡ activo"
EXPENSE_ALREADY_REVIEWED = "El gasto ya ha sido revisado"
INVALID_STATUS_TRANSITION = "TransiciÃ³n de estado no vÃ¡lida"
REJECTION_REASON_REQUIRED = "El motivo de rechazo es obligatorio"
UNAUTHORIZED_ACTION = "No tienes permisos para esta acciÃ³n"
INSUFFICIENT_BALANCE = "Saldo insuficiente para el gasto"
NO_ACTIVE_ASSIGNMENT = "No tienes asignaciÃ³n activa para este beneficio"


def create_expense(db: Session, payload: ExpenseCreate, user_id: int) -> ExpenseResponse:
    benefit = db.get(Benefit, payload.benefit_id)
    if benefit is None:
        raise NotFoundError(BENEFIT_NOT_FOUND)
    if not benefit.is_active:
        raise AppError(BENEFIT_INACTIVE, status_code=400, code="benefit_inactive")

    _validate_balance_and_assignment(db, user_id, benefit, payload.amount, payload.expense_date)

    expense = Expense(
        user_id=user_id,
        benefit_id=payload.benefit_id,
        amount=payload.amount,
        expense_date=payload.expense_date,
        description=payload.description.strip(),
        status="PENDING",
    )
    db.add(expense)
    db.flush()

    _create_expense_allocations(db, expense, user_id, benefit)

    history = ExpenseHistory(
        expense_id=expense.id,
        actor_id=user_id,
        previous_status=None,
        new_status="PENDING",
        reason=None,
    )
    db.add(history)

    db.commit()
    db.refresh(expense)
    return to_response(expense, db)


def list_expenses(
    db: Session,
    user: User,
    *,
    status_filter: str | None = None,
    user_id_filter: int | None = None,
) -> list[ExpenseListResponse]:
    statement = (
        select(
            Expense,
            Benefit.name.label("benefit_name"),
            User.full_name.label("user_full_name"),
        )
        .join(Benefit, Expense.benefit_id == Benefit.id)
        .join(User, Expense.user_id == User.id)
    )

    if user.role == UserRole.EMPLOYEE.value:
        statement = statement.where(Expense.user_id == user.id)
    elif user_id_filter is not None:
        statement = statement.where(Expense.user_id == user_id_filter)

    if status_filter:
        statement = statement.where(Expense.status == status_filter)

    statement = statement.order_by(Expense.created_at.desc())

    rows = db.execute(statement).all()
    return [to_list_response(row) for row in rows]


def get_expense(db: Session, expense_id: int, user: User) -> ExpenseDetailResponse:
    expense = _get_expense_or_404(db, expense_id)

    if user.role == UserRole.EMPLOYEE.value and expense.user_id != user.id:
        raise AppError(UNAUTHORIZED_ACTION, status_code=403, code="forbidden")

    benefit = db.get(Benefit, expense.benefit_id)
    expense_user = db.get(User, expense.user_id)
    reviewed_by = db.get(User, expense.reviewed_by_id) if expense.reviewed_by_id else None

    return ExpenseDetailResponse(
        id=expense.id,
        user_id=expense.user_id,
        benefit_id=expense.benefit_id,
        amount=expense.amount,
        expense_date=expense.expense_date,
        description=expense.description,
        status=expense.status,
        rejection_reason=expense.rejection_reason,
        reviewed_by_id=expense.reviewed_by_id,
        reviewed_at=expense.reviewed_at,
        created_at=expense.created_at,
        benefit_name=benefit.name if benefit else "",
        user_full_name=expense_user.full_name if expense_user else "",
        reviewed_by_name=reviewed_by.full_name if reviewed_by else None,
        attachments=_get_attachments(db, expense.id),
    )


def approve_expense(
    db: Session,
    expense_id: int,
    admin: User,
    reason: str | None = None,
) -> ExpenseResponse:
    expense = _get_expense_or_404(db, expense_id)

    if expense.status != "PENDING":
        raise AppError(EXPENSE_ALREADY_REVIEWED, status_code=400, code="already_reviewed")

    previous_status = expense.status
    expense.status = "APPROVED"
    expense.reviewed_by_id = admin.id
    expense.reviewed_at = datetime.now(UTC)

    history = ExpenseHistory(
        expense_id=expense.id,
        actor_id=admin.id,
        previous_status=previous_status,
        new_status="APPROVED",
        reason=reason,
    )
    db.add(history)

    db.commit()
    db.refresh(expense)
    return to_response(expense, db)


def reject_expense(
    db: Session,
    expense_id: int,
    admin: User,
    payload: ExpenseReject,
) -> ExpenseResponse:
    expense = _get_expense_or_404(db, expense_id)

    if expense.status != "PENDING":
        raise AppError(EXPENSE_ALREADY_REVIEWED, status_code=400, code="already_reviewed")

    previous_status = expense.status
    expense.status = "REJECTED"
    expense.rejection_reason = payload.reason.strip()
    expense.reviewed_by_id = admin.id
    expense.reviewed_at = datetime.now(UTC)

    history = ExpenseHistory(
        expense_id=expense.id,
        actor_id=admin.id,
        previous_status=previous_status,
        new_status="REJECTED",
        reason=payload.reason.strip(),
    )
    db.add(history)

    db.commit()
    db.refresh(expense)
    return to_response(expense, db)


def get_expense_history(db: Session, expense_id: int) -> list[ExpenseHistoryResponse]:
    _get_expense_or_404(db, expense_id)

    statement = (
        select(ExpenseHistory, User.full_name.label("actor_full_name"))
        .join(User, ExpenseHistory.actor_id == User.id)
        .where(ExpenseHistory.expense_id == expense_id)
        .order_by(ExpenseHistory.created_at.desc())
    )

    rows = db.execute(statement).all()
    return [
        ExpenseHistoryResponse(
            id=row.ExpenseHistory.id,
            expense_id=row.ExpenseHistory.expense_id,
            actor_id=row.ExpenseHistory.actor_id,
            previous_status=row.ExpenseHistory.previous_status,
            new_status=row.ExpenseHistory.new_status,
            reason=row.ExpenseHistory.reason,
            created_at=row.ExpenseHistory.created_at,
            actor_full_name=row.actor_full_name,
        )
        for row in rows
    ]


def update_expense(
    db: Session,
    expense_id: int,
    user: User,
    payload: ExpenseUpdate,
) -> ExpenseResponse:
    expense = _get_expense_or_404(db, expense_id)

    if expense.user_id != user.id:
        raise AppError(UNAUTHORIZED_ACTION, status_code=403, code="forbidden")

    if expense.status != "PENDING":
        raise AppError(
            "Solo se pueden modificar gastos en estado PENDING",
            status_code=400,
            code="invalid_status_for_update",
        )

    update_data = payload.model_dump(exclude_unset=True)

    if "benefit_id" in update_data or "amount" in update_data or "expense_date" in update_data:
        new_benefit_id = update_data.get("benefit_id", expense.benefit_id)
        new_amount = update_data.get("amount", expense.amount)
        new_expense_date = update_data.get("expense_date", expense.expense_date)

        benefit = db.get(Benefit, new_benefit_id)
        if benefit is None:
            raise NotFoundError(BENEFIT_NOT_FOUND)
        if not benefit.is_active:
            raise AppError(BENEFIT_INACTIVE, status_code=400, code="benefit_inactive")

        _validate_balance_and_assignment(
            db, user.id, benefit, new_amount, new_expense_date
        )

        if "benefit_id" in update_data:
            db.execute(
                ExpenseAllocation.__table__.delete().where(
                    ExpenseAllocation.expense_id == expense_id
                )
            )
            _create_expense_allocations(db, expense, user.id, benefit)

    for field, value in update_data.items():
        if isinstance(value, str):
            value = value.strip()
        setattr(expense, field, value)

    db.commit()
    db.refresh(expense)
    return to_response(expense, db)


def _get_expense_or_404(db: Session, expense_id: int) -> Expense:
    expense = db.get(Expense, expense_id)
    if expense is None:
        raise NotFoundError(EXPENSE_NOT_FOUND)
    return expense


def _validate_balance_and_assignment(
    db: Session,
    user_id: int,
    benefit: Benefit,
    amount: Decimal,
    expense_date: date,
) -> None:
    assignments = db.scalars(
        select(EmployeeAssignment).where(
            EmployeeAssignment.user_id == user_id,
            EmployeeAssignment.is_active.is_(True),
        )
    ).all()

    if not assignments:
        raise AppError(NO_ACTIVE_ASSIGNMENT, status_code=400, code="no_active_assignment")

    package_benefits = db.scalars(
        select(PackageBenefit).where(
            PackageBenefit.benefit_id == benefit.id,
            PackageBenefit.package_id.in_([a.package_id for a in assignments]),
        )
    ).all()

    if not package_benefits:
        raise AppError(NO_ACTIVE_ASSIGNMENT, status_code=400, code="no_active_assignment")

    from app.services.balance_service import _current_period, _load_consumption

    current = _current_period(db)
    if current is None:
        raise AppError(
            "No hay periodo de presupuesto activo",
            status_code=400,
            code="no_active_period",
        )

    first_day, next_first_day = current
    if expense_date < first_day or expense_date >= next_first_day:
        raise AppError(
            "La fecha del gasto debe estar en el periodo de presupuesto actual",
            status_code=400,
            code="expense_date_out_of_period",
        )

    package_ids = {pb.package_id for pb in package_benefits}
    assignment_ids = [a.id for a in assignments if a.package_id in package_ids]
    consumption = _load_consumption(db, assignment_ids, first_day, next_first_day)

    total_available = Decimal("0")
    for assignment_id in assignment_ids:
        assignment = next(a for a in assignments if a.id == assignment_id)
        assigned = assignment.assigned_amount
        consumed = consumption.get(assignment_id, {}).get("approved", Decimal("0")) + \
                   consumption.get(assignment_id, {}).get("pending", Decimal("0"))
        available = assigned - consumed
        if available > 0:
            total_available += available

    if total_available < amount:
        raise AppError(INSUFFICIENT_BALANCE, status_code=400, code="insufficient_balance")


def _create_expense_allocations(
    db: Session,
    expense: Expense,
    user_id: int,
    benefit: Benefit,
) -> None:
    assignments = db.scalars(
        select(EmployeeAssignment).where(
            EmployeeAssignment.user_id == user_id,
            EmployeeAssignment.is_active.is_(True),
        )
    ).all()

    package_benefits = db.scalars(
        select(PackageBenefit).where(
            PackageBenefit.benefit_id == benefit.id,
            PackageBenefit.package_id.in_([a.package_id for a in assignments]),
        )
    ).all()

    for pb in package_benefits:
        assignment = next(a for a in assignments if a.package_id == pb.package_id)
        allocation = ExpenseAllocation(
            expense_id=expense.id,
            employee_assignment_id=assignment.id,
            package_id=pb.package_id,
            benefit_id=benefit.id,
            amount=expense.amount,
        )
        db.add(allocation)


def _get_attachments(db: Session, expense_id: int) -> list[Attachment]:
    return list(
        db.scalars(
            select(Attachment).where(Attachment.expense_id == expense_id)
        )
    )


def to_response(expense: Expense, db: Session | None = None) -> ExpenseResponse:
    attachments = []
    if db:
        attachments = _get_attachments(db, expense.id)
    return ExpenseResponse(
        id=expense.id,
        user_id=expense.user_id,
        benefit_id=expense.benefit_id,
        amount=expense.amount,
        expense_date=expense.expense_date,
        description=expense.description,
        status=expense.status,
        rejection_reason=expense.rejection_reason,
        reviewed_by_id=expense.reviewed_by_id,
        reviewed_at=expense.reviewed_at,
        created_at=expense.created_at,
        attachments=attachments,
    )


def to_list_response(row: tuple) -> ExpenseListResponse:
    expense = row[0]
    return ExpenseListResponse(
        id=expense.id,
        user_id=expense.user_id,
        user_full_name=row[2],
        benefit_id=expense.benefit_id,
        benefit_name=row[1],
        amount=expense.amount,
        expense_date=expense.expense_date,
        description=expense.description,
        status=expense.status,
        rejection_reason=expense.rejection_reason,
        reviewed_by_id=expense.reviewed_by_id,
        reviewed_at=expense.reviewed_at,
        created_at=expense.created_at,
    )
