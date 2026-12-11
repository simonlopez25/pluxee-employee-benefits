from __future__ import annotations

from datetime import UTC, date, datetime
from decimal import ROUND_HALF_UP, Decimal

from fastapi import UploadFile
from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from app.core.constants import UserRole
from app.core.errors import AppError, NotFoundError, ValidationError
from app.models import (
    Attachment,
    Benefit,
    EmployeeAssignment,
    Expense,
    ExpenseAllocation,
    ExpenseHistory,
    User,
)
from app.schemas.expense import (
    ExpenseDetailResponse,
    ExpenseHistoryItemResponse,
    ExpenseHistoryListResponse,
    ExpenseHistoryResponse,
    ExpenseListPageResponse,
    ExpenseListResponse,
    ExpenseReject,
    ExpenseResponse,
    ExpenseUpdate,
)
from app.services import allocation, balance_service, expense_storage

ZERO = Decimal("0.00")
CENT = Decimal("0.01")
EXPENSE_NOT_FOUND = "El gasto no existe"
BENEFIT_NOT_FOUND = "Beneficio no encontrado"
BENEFIT_UNAVAILABLE = "Beneficio no disponible"
INVALID_AMOUNT = "El importe debe ser mayor que 0"
EMPTY_DESCRIPTION = "Indica el comercio donde realizaste el gasto"
NO_BALANCE = "No tienes saldo restante"
OUT_OF_PERIOD = "La fecha del gasto debe estar dentro del mes en curso"
INVALID_DATE_RANGE = "La fecha de inicio no puede ser posterior a la fecha final"
EXPENSE_ALREADY_REVIEWED = "El gasto ya ha sido revisado"
REJECTION_REASON_REQUIRED = "El motivo de rechazo es obligatorio"
UNAUTHORIZED_ACTION = "No tienes permisos para esta acción"
ATTACHMENT_NOT_FOUND = "El justificante no existe"


def _check_period(expense_date: date, period: date | None) -> None:
    if period is None:
        return
    if (expense_date.year, expense_date.month) != (period.year, period.month):
        raise ValidationError(OUT_OF_PERIOD)


def _assignments_by_package(
    db: Session, user_id: int, package_ids: list[int]
) -> dict[int, int]:
    if not package_ids:
        return {}
    rows = db.scalars(
        select(EmployeeAssignment).where(
            EmployeeAssignment.user_id == user_id,
            EmployeeAssignment.package_id.in_(package_ids),
            EmployeeAssignment.is_active.is_(True),
        )
    ).all()
    return {row.package_id: row.id for row in rows}


def _plan_expense_allocations(
    db: Session,
    *,
    user_id: int,
    benefit_id: int,
    amount: Decimal,
    expense_date: date,
) -> tuple[list[tuple[int, Decimal]], dict[int, int]]:
    benefit = db.get(Benefit, benefit_id)
    if benefit is None:
        raise NotFoundError(BENEFIT_NOT_FOUND)
    if not benefit.is_active:
        raise ValidationError(BENEFIT_UNAVAILABLE)

    balance = balance_service.get_balance(db, user_id)
    _check_period(expense_date, balance.period)

    candidates = [
        package
        for package in balance.packages
        if any(item.benefit_id == benefit.id for item in package.benefits)
    ]
    assignment_ids = _assignments_by_package(
        db, user_id, [package.package_id for package in candidates]
    )
    packages = [
        package
        for package in candidates
        if package.package_id in assignment_ids and package.available > ZERO
    ]
    total = sum((package.available for package in packages), ZERO)
    if amount > total:
        raise ValidationError(NO_BALANCE)

    try:
        shares = allocation.split_expense(packages, amount)
    except ValueError as exc:
        raise ValidationError(str(exc)) from exc

    return shares, assignment_ids


async def create_expense(
    db: Session,
    *,
    user_id: int,
    benefit_id: int,
    amount: Decimal,
    expense_date: date,
    description: str,
    files: list[UploadFile],
) -> ExpenseResponse:
    amount = amount.quantize(CENT, rounding=ROUND_HALF_UP)
    if amount <= 0:
        raise ValidationError(INVALID_AMOUNT)

    description = description.strip()
    if not description:
        raise ValidationError(EMPTY_DESCRIPTION)

    shares, assignment_ids = _plan_expense_allocations(
        db,
        user_id=user_id,
        benefit_id=benefit_id,
        amount=amount,
        expense_date=expense_date,
    )

    stored = await expense_storage.collect(files)

    expense = Expense(
        user_id=user_id,
        benefit_id=benefit_id,
        amount=amount,
        expense_date=expense_date,
        description=description,
    )
    db.add(expense)
    db.flush()

    attachments = [
        Attachment(
            expense_id=expense.id,
            content=item.content,
            original_name=item.original_name,
            mime_type=item.mime_type,
        )
        for item in stored
    ]
    db.add_all(attachments)
    db.add_all(
        [
            ExpenseAllocation(
                expense_id=expense.id,
                employee_assignment_id=assignment_ids[package_id],
                package_id=package_id,
                benefit_id=benefit_id,
                amount=share,
            )
            for package_id, share in shares
        ]
    )
    db.add(
        ExpenseHistory(
            expense_id=expense.id,
            actor_id=user_id,
            previous_status=None,
            new_status="PENDING",
            reason=None,
        )
    )
    db.commit()
    db.refresh(expense)

    return to_response(expense, db, attachments=attachments)


def list_expenses(
    db: Session,
    user: User,
    *,
    status_filter: str | None = None,
    user_id_filter: int | None = None,
    page: int = 1,
    size: int = 10,
) -> ExpenseListPageResponse:
    base_filters = []
    if user.role == UserRole.EMPLOYEE.value:
        base_filters.append(Expense.user_id == user.id)
    elif user_id_filter is not None:
        base_filters.append(Expense.user_id == user_id_filter)

    filters = [*base_filters]
    if status_filter:
        filters.append(Expense.status == status_filter)

    count_rows = db.execute(
        select(Expense.status, func.count()).where(*base_filters).group_by(Expense.status)
    ).all()
    counts = {"PENDING": 0, "APPROVED": 0, "REJECTED": 0}
    counts.update(dict(count_rows))
    counts["ALL"] = sum(row_count for _, row_count in count_rows)

    total = db.execute(select(func.count()).select_from(Expense).where(*filters)).scalar_one()

    statement = (
        select(
            Expense,
            Benefit.name.label("benefit_name"),
            User.full_name.label("user_full_name"),
        )
        .join(Benefit, Expense.benefit_id == Benefit.id)
        .join(User, Expense.user_id == User.id)
        .where(*filters)
        .order_by(Expense.created_at.desc(), Expense.id.desc())
        .offset((page - 1) * size)
        .limit(size)
    )

    items = [to_list_response(row) for row in db.execute(statement)]

    return ExpenseListPageResponse(
        items=items,
        total=total,
        page=page,
        size=size,
        counts=counts,
    )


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

    cleaned_reason = reason.strip() if reason else None
    history = ExpenseHistory(
        expense_id=expense.id,
        actor_id=admin.id,
        previous_status=previous_status,
        new_status="APPROVED",
        reason=cleaned_reason,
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

    reason = payload.reason.strip()
    if not reason:
        raise ValidationError(REJECTION_REASON_REQUIRED)

    previous_status = expense.status
    expense.status = "REJECTED"
    expense.rejection_reason = reason
    expense.reviewed_by_id = admin.id
    expense.reviewed_at = datetime.now(UTC)

    history = ExpenseHistory(
        expense_id=expense.id,
        actor_id=admin.id,
        previous_status=previous_status,
        new_status="REJECTED",
        reason=reason,
    )
    db.add(history)

    db.commit()
    db.refresh(expense)
    return to_response(expense, db)


def get_expense_history(db: Session, expense_id: int) -> list[ExpenseHistoryResponse]:
    _get_expense_or_404(db, expense_id)

    statement = (
        select(
            ExpenseHistory,
            User.full_name.label("actor_full_name"),
            User.role.label("actor_role"),
        )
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
            actor_role=row.actor_role,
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

    if "description" in update_data:
        cleaned_description = update_data["description"].strip()
        if not cleaned_description:
            raise ValidationError(EMPTY_DESCRIPTION)
        update_data["description"] = cleaned_description

    if "amount" in update_data:
        quantized_amount = update_data["amount"].quantize(CENT, rounding=ROUND_HALF_UP)
        if quantized_amount <= 0:
            raise ValidationError(INVALID_AMOUNT)
        update_data["amount"] = quantized_amount

    if "benefit_id" in update_data or "amount" in update_data or "expense_date" in update_data:
        new_benefit_id = update_data.get("benefit_id", expense.benefit_id)
        new_amount = update_data.get("amount", expense.amount)
        new_expense_date = update_data.get("expense_date", expense.expense_date)

        db.execute(
            delete(ExpenseAllocation).where(ExpenseAllocation.expense_id == expense_id)
        )
        db.flush()

        shares, assignment_ids = _plan_expense_allocations(
            db,
            user_id=user.id,
            benefit_id=new_benefit_id,
            amount=new_amount,
            expense_date=new_expense_date,
        )
        db.add_all(
            [
                ExpenseAllocation(
                    expense_id=expense.id,
                    employee_assignment_id=assignment_ids[package_id],
                    package_id=package_id,
                    benefit_id=new_benefit_id,
                    amount=share,
                )
                for package_id, share in shares
            ]
        )

    for field, value in update_data.items():
        setattr(expense, field, value)

    db.commit()
    db.refresh(expense)
    return to_response(expense, db)


def get_attachment(db: Session, expense_id: int, attachment_id: int, user: User) -> Attachment:
    expense = _get_expense_or_404(db, expense_id)
    if user.role == UserRole.EMPLOYEE.value and expense.user_id != user.id:
        raise AppError(UNAUTHORIZED_ACTION, status_code=403, code="forbidden")

    attachment = db.get(Attachment, attachment_id)
    if attachment is None or attachment.expense_id != expense_id:
        raise NotFoundError(ATTACHMENT_NOT_FOUND)
    return attachment


def _get_expense_or_404(db: Session, expense_id: int) -> Expense:
    expense = db.get(Expense, expense_id)
    if expense is None:
        raise NotFoundError(EXPENSE_NOT_FOUND)
    return expense


def _get_attachments(db: Session, expense_id: int) -> list[Attachment]:
    return list(
        db.scalars(
            select(Attachment).where(Attachment.expense_id == expense_id)
        )
    )


def to_response(
    expense: Expense,
    db: Session | None = None,
    *,
    attachments: list[Attachment] | None = None,
) -> ExpenseResponse:
    if attachments is None:
        attachments = _get_attachments(db, expense.id) if db else []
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


def list_my_expenses(
    db: Session,
    *,
    user_id: int,
    status_filter: str | None = None,
    date_from: date | None = None,
    date_to: date | None = None,
    page: int = 1,
    size: int = 20,
) -> ExpenseHistoryListResponse:
    if date_from is not None and date_to is not None and date_from > date_to:
        raise ValidationError(INVALID_DATE_RANGE)

    filters = [Expense.user_id == user_id]
    if status_filter is not None:
        filters.append(Expense.status == status_filter)
    if date_from is not None:
        filters.append(Expense.expense_date >= date_from)
    if date_to is not None:
        filters.append(Expense.expense_date <= date_to)

    total = db.execute(select(func.count()).select_from(Expense).where(*filters)).scalar_one()

    statement = (
        select(Expense, Benefit.name.label("benefit_name"))
        .join(Benefit, Benefit.id == Expense.benefit_id)
        .where(*filters)
        .order_by(Expense.expense_date.desc(), Expense.id.desc())
        .offset((page - 1) * size)
        .limit(size)
    )

    items = [
        ExpenseHistoryItemResponse(
            id=expense.id,
            benefit_id=expense.benefit_id,
            benefit_name=benefit_name,
            amount=expense.amount,
            expense_date=expense.expense_date,
            description=expense.description,
            status=expense.status,
            rejection_reason=expense.rejection_reason,
            created_at=expense.created_at,
        )
        for expense, benefit_name in db.execute(statement)
    ]

    return ExpenseHistoryListResponse(items=items, total=total, page=page, size=size)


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
