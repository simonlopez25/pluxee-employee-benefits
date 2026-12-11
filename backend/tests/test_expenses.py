from __future__ import annotations

from datetime import date, timedelta
from decimal import Decimal

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import delete, func, select

from app.core.database import SessionLocal
from app.core.security import create_access_token, hash_password
from app.main import app
from app.models import (
    Attachment,
    AuditLog,
    Benefit,
    Department,
    DepartmentBudget,
    EmployeeAssignment,
    Expense,
    ExpenseAllocation,
    ExpenseHistory,
    GlobalBudget,
    Package,
    PackageBenefit,
    User,
)

client = TestClient(app)
pytestmark = pytest.mark.usefixtures("real_auth")

TEST_NAME_PREFIX = "Test Expenses HU14"
TEST_PERIOD = date.today().replace(day=1)
_PDF_BYTES = b"%PDF-1.4\n4 0 obj\n<<>>\nendobj\n%%EOF\n"


def _delete_test_data() -> None:
    with SessionLocal() as db:
        test_deps = select(Department.id).where(
            func.lower(Department.name).startswith(TEST_NAME_PREFIX.lower())
        )
        test_users = select(User.id).where(
            func.lower(User.email).startswith("test-expenses-hu14")
        )
        test_pkgs = select(Package.id).where(
            func.lower(Package.name).startswith(TEST_NAME_PREFIX.lower())
        )
        test_benefits = select(Benefit.id).where(
            func.lower(Benefit.name).startswith(TEST_NAME_PREFIX.lower())
        )
        expense_ids = select(Expense.id).where(Expense.user_id.in_(test_users))

        db.execute(
            delete(ExpenseHistory).where(ExpenseHistory.expense_id.in_(expense_ids))
        )
        db.execute(
            delete(ExpenseAllocation).where(
                ExpenseAllocation.expense_id.in_(expense_ids)
            )
        )
        db.execute(delete(Attachment).where(Attachment.expense_id.in_(expense_ids)))
        db.execute(
            delete(ExpenseHistory).where(ExpenseHistory.actor_id.in_(test_users))
        )
        db.execute(delete(Expense).where(Expense.user_id.in_(test_users)))
        db.execute(
            delete(EmployeeAssignment).where(
                EmployeeAssignment.user_id.in_(test_users)
            )
        )
        db.execute(
            delete(DepartmentBudget).where(
                DepartmentBudget.department_id.in_(test_deps)
            )
        )
        db.execute(
            delete(PackageBenefit).where(PackageBenefit.package_id.in_(test_pkgs))
        )
        db.execute(delete(Package).where(Package.id.in_(test_pkgs)))
        db.execute(delete(Benefit).where(Benefit.id.in_(test_benefits)))
        db.execute(delete(AuditLog).where(AuditLog.actor_id.in_(test_users)))
        db.execute(delete(User).where(User.id.in_(test_users)))
        db.execute(delete(Department).where(Department.id.in_(test_deps)))
        db.commit()


@pytest.fixture(autouse=True)
def clean_test_data():
    _delete_test_data()
    yield
    _delete_test_data()


def _auth_header(user_id: int) -> dict[str, str]:
    return {"Authorization": f"Bearer {create_access_token(user_id, 'EMPLOYEE')}"}


def _ensure_period(db) -> GlobalBudget:
    gb = db.scalar(select(GlobalBudget).where(GlobalBudget.period == TEST_PERIOD))
    if gb is None:
        gb = GlobalBudget(period=TEST_PERIOD, amount=Decimal("10000.00"))
        db.add(gb)
        db.flush()
    return gb


def _scenario(suffix: str, assigned: str) -> tuple[User, Benefit]:
    with SessionLocal() as db:
        gb = _ensure_period(db)
        dep = Department(name=f"{TEST_NAME_PREFIX} {suffix}")
        db.add(dep)
        db.flush()
        db.add(
            DepartmentBudget(
                global_budget_id=gb.id,
                department_id=dep.id,
                amount=Decimal(assigned),
            )
        )
        user = User(
            full_name=f"{TEST_NAME_PREFIX} {suffix}",
            email=f"test-expenses-hu14-{suffix.lower().replace(' ', '-')}@pluxee.test",
            password_hash=hash_password("Prueba123!"),
            role="EMPLOYEE",
            department_id=dep.id,
            must_change_password=False,
            is_active=True,
        )
        db.add(user)
        benefit = Benefit(
            name=f"{TEST_NAME_PREFIX} {suffix}",
            description=suffix,
            is_basic=True,
            is_active=True,
        )
        db.add(benefit)
        db.flush()
        package = Package(
            name=f"{TEST_NAME_PREFIX} {suffix}",
            default_amount=Decimal(assigned),
            department_id=dep.id,
            is_active=True,
        )
        db.add(package)
        db.flush()
        db.add(PackageBenefit(package_id=package.id, benefit_id=benefit.id))
        db.add(
            EmployeeAssignment(
                package_id=package.id,
                user_id=user.id,
                assigned_amount=Decimal(assigned),
                is_active=True,
            )
        )
        db.commit()
        return user, benefit


def _scenario_pablo(suffix: str) -> tuple[User, Benefit, int, int]:
    with SessionLocal() as db:
        gb = _ensure_period(db)
        dep = Department(name=f"{TEST_NAME_PREFIX} {suffix}")
        db.add(dep)
        db.flush()
        db.add(
            DepartmentBudget(
                global_budget_id=gb.id,
                department_id=dep.id,
                amount=Decimal("160.00"),
            )
        )
        user = User(
            full_name=f"{TEST_NAME_PREFIX} {suffix}",
            email=f"test-expenses-hu14-{suffix.lower()}@pluxee.test",
            password_hash=hash_password("Prueba123!"),
            role="EMPLOYEE",
            department_id=dep.id,
            must_change_password=False,
            is_active=True,
        )
        db.add(user)
        comida = Benefit(
            name=f"{TEST_NAME_PREFIX} {suffix} Comida",
            description=suffix,
            is_basic=True,
            is_active=True,
        )
        transporte = Benefit(
            name=f"{TEST_NAME_PREFIX} {suffix} Transporte",
            description=suffix,
            is_basic=True,
            is_active=True,
        )
        db.add_all([comida, transporte])
        db.flush()
        multi = Package(
            name=f"{TEST_NAME_PREFIX} {suffix} Multi",
            default_amount=Decimal("100.00"),
            department_id=dep.id,
            is_active=True,
        )
        mono = Package(
            name=f"{TEST_NAME_PREFIX} {suffix} Mono",
            default_amount=Decimal("60.00"),
            department_id=dep.id,
            is_active=True,
        )
        db.add_all([multi, mono])
        db.flush()
        db.add_all(
            [
                PackageBenefit(package_id=multi.id, benefit_id=comida.id),
                PackageBenefit(package_id=multi.id, benefit_id=transporte.id),
                PackageBenefit(package_id=mono.id, benefit_id=comida.id),
            ]
        )
        db.add_all(
            [
                EmployeeAssignment(
                    package_id=multi.id,
                    user_id=user.id,
                    assigned_amount=Decimal("100.00"),
                    is_active=True,
                ),
                EmployeeAssignment(
                    package_id=mono.id,
                    user_id=user.id,
                    assigned_amount=Decimal("60.00"),
                    is_active=True,
                ),
            ]
        )
        db.commit()
        return user, comida, mono.id, multi.id


def _next_period() -> date:
    if date.today().month == 12:
        return date(date.today().year + 1, 1, 1)
    return date(date.today().year, date.today().month + 1, 1)


def _post_expense(
    headers: dict[str, str],
    *,
    benefit_id: int,
    amount: str,
    expense_date: date,
    files: list | None = None,
):
    data = {
        "benefit_id": str(benefit_id),
        "amount": amount,
        "expense_date": expense_date.isoformat(),
        "description": "Restaurante La Plaza",
    }
    if files is None:
        files = [("files", ("ticket.pdf", _PDF_BYTES, "application/pdf"))]
    return client.post("/api/expenses", data=data, files=files, headers=headers)

def _insert_expense(
    user_id: int,
    benefit_id: int,
    *,
    amount: str,
    expense_date: date,
    status: str = "PENDING",
    rejection_reason: str | None = None,
) -> int:
    with SessionLocal() as db:
        expense = Expense(
            user_id=user_id,
            benefit_id=benefit_id,
            amount=Decimal(amount),
            expense_date=expense_date,
            description="Restaurante La Plaza",
            status=status,
            rejection_reason=rejection_reason,
        )
        db.add(expense)
        db.commit()
        return expense.id

def test_create_expense_requires_auth() -> None:
    response = _post_expense(
        {},
        benefit_id=1,
        amount="10.00",
        expense_date=date.today(),
    )
    assert response.status_code == 401


def test_unknown_benefit_returns_404() -> None:
    user, _ = _scenario("BeneficioInexistente", "100.00")
    response = _post_expense(
        _auth_header(user.id),
        benefit_id=999999,
        amount="10.00",
        expense_date=date.today(),
    )
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "not_found"


def test_missing_receipt_is_rejected() -> None:
    user, benefit = _scenario("SinJustificante", "100.00")
    response = _post_expense(
        _auth_header(user.id),
        benefit_id=benefit.id,
        amount="10.00",
        expense_date=date.today(),
        files=[],
    )
    assert response.status_code == 422


def test_without_balance_is_rejected() -> None:
    user, benefit = _scenario("SaldoCero", "0.00")
    response = _post_expense(
        _auth_header(user.id),
        benefit_id=benefit.id,
        amount="10.00",
        expense_date=date.today(),
    )
    assert response.status_code == 400
    assert response.json()["error"]["message"] == "No tienes saldo restante"


def test_amount_over_balance_is_rejected() -> None:
    user, benefit = _scenario("SaldoInsuficiente", "100.00")
    response = _post_expense(
        _auth_header(user.id),
        benefit_id=benefit.id,
        amount="150.00",
        expense_date=date.today(),
    )
    assert response.status_code == 400
    assert response.json()["error"]["message"] == "No tienes saldo restante"


def test_date_out_of_current_period_is_rejected() -> None:
    user, benefit = _scenario("FueraDeMes", "100.00")
    response = _post_expense(
        _auth_header(user.id),
        benefit_id=benefit.id,
        amount="10.00",
        expense_date=_next_period(),
    )
    assert response.status_code == 400
    assert (
        response.json()["error"]["message"]
        == "La fecha del gasto debe estar dentro del mes en curso"
    )


def test_invalid_receipt_type_is_rejected() -> None:
    user, benefit = _scenario("TipoInvalido", "100.00")
    response = _post_expense(
        _auth_header(user.id),
        benefit_id=benefit.id,
        amount="10.00",
        expense_date=date.today(),
        files=[("files", ("notas.txt", b"texto plano", "text/plain"))],
    )
    assert response.status_code == 400
    assert "PDF" in response.json()["error"]["message"]


def test_create_expense_persists_and_decreases_balance() -> None:
    user, benefit = _scenario("AltaCorrecta", "100.00")
    headers = _auth_header(user.id)
    before = client.get("/api/balance/me", headers=headers).json()

    response = _post_expense(
        headers,
        benefit_id=benefit.id,
        amount="30.00",
        expense_date=date.today(),
    )

    assert response.status_code == 201
    body = response.json()
    assert body["status"] == "PENDING"
    assert len(body["attachments"]) == 1

    with SessionLocal() as db:
        allocated = db.scalar(
            select(func.sum(ExpenseAllocation.amount)).where(
                ExpenseAllocation.expense_id == body["id"]
            )
        )
        attachment = db.scalar(
            select(Attachment).where(Attachment.expense_id == body["id"])
        )
    assert Decimal(allocated) == Decimal("30.00")
    assert attachment.content == _PDF_BYTES

    after = client.get("/api/balance/me", headers=headers).json()
    assert Decimal(after["available_total"]) == (
        Decimal(before["available_total"]) - Decimal("30.00")
    )


def test_allocation_consumes_single_benefit_package_first() -> None:
    user, benefit, mono_id, multi_id = _scenario_pablo("RepartoPrioritario")
    headers = _auth_header(user.id)

    response = _post_expense(
        headers,
        benefit_id=benefit.id,
        amount="80.00",
        expense_date=date.today(),
    )

    assert response.status_code == 201

    with SessionLocal() as db:
        rows = db.execute(
            select(ExpenseAllocation.package_id, ExpenseAllocation.amount).where(
                ExpenseAllocation.expense_id == response.json()["id"]
            )
        ).all()

    allocations = dict(rows)

    assert allocations == {mono_id: Decimal("60.00"), multi_id: Decimal("20.00")}
    assert sum(allocations.values(), Decimal("0.00")) == Decimal("80.00")

def test_history_requires_auth() -> None:
    response = client.get("/api/expenses/my-history")
    assert response.status_code == 401


def test_history_shows_only_own_expenses() -> None:
    user, benefit = _scenario("HistorialAislamiento", "100.00")
    other, other_benefit = _scenario("HistorialAjenos", "100.00")
    _insert_expense(other.id, other_benefit.id, amount="10.00", expense_date=date.today())
    own_id = _insert_expense(user.id, benefit.id, amount="20.00", expense_date=date.today())

    response = client.get("/api/expenses/my-history", headers=_auth_header(user.id))

    assert response.status_code == 200
    body = response.json()
    assert body["page"] == 1
    assert body["size"] == 20
    assert [item["id"] for item in body["items"]] == [own_id]


def test_history_filters_by_status() -> None:
    user, benefit = _scenario("HistorialEstado", "100.00")
    _insert_expense(user.id, benefit.id, amount="10.00", expense_date=date.today())
    approved_id = _insert_expense(
        user.id, benefit.id, amount="20.00", expense_date=date.today(), status="APPROVED"
    )

    response = client.get(
        "/api/expenses/my-history?status=APPROVED", headers=_auth_header(user.id)
    )

    assert response.status_code == 200
    assert [item["id"] for item in response.json()["items"]] == [approved_id]


def test_history_filters_by_date_range() -> None:
    user, benefit = _scenario("HistorialFechas", "100.00")
    today = date.today()
    _insert_expense(user.id, benefit.id, amount="10.00", expense_date=today - timedelta(days=10))
    inside_id = _insert_expense(
        user.id, benefit.id, amount="20.00", expense_date=today - timedelta(days=2)
    )
    _insert_expense(user.id, benefit.id, amount="30.00", expense_date=today)

    response = client.get(
        f"/api/expenses/my-history"
        f"?date_from={(today - timedelta(days=5)).isoformat()}"
        f"&date_to={(today - timedelta(days=1)).isoformat()}",
        headers=_auth_header(user.id),
    )

    assert response.status_code == 200
    assert [item["id"] for item in response.json()["items"]] == [inside_id]


def test_history_orders_newest_first() -> None:
    user, benefit = _scenario("HistorialOrden", "100.00")
    today = date.today()
    oldest = _insert_expense(
        user.id, benefit.id, amount="10.00", expense_date=today - timedelta(days=2)
    )
    newest = _insert_expense(user.id, benefit.id, amount="20.00", expense_date=today)
    middle = _insert_expense(
        user.id, benefit.id, amount="30.00", expense_date=today - timedelta(days=1)
    )

    response = client.get("/api/expenses/my-history", headers=_auth_header(user.id))

    assert response.status_code == 200
    assert [item["id"] for item in response.json()["items"]] == [newest, middle, oldest]


def test_history_paginates_results() -> None:
    user, benefit = _scenario("HistorialPaginacion", "100.00")
    today = date.today()
    first = _insert_expense(user.id, benefit.id, amount="10.00", expense_date=today)
    second = _insert_expense(user.id, benefit.id, amount="20.00", expense_date=today)
    third = _insert_expense(user.id, benefit.id, amount="30.00", expense_date=today)

    response = client.get("/api/expenses/my-history?page=1&size=2", headers=_auth_header(user.id))

    assert response.status_code == 200
    body = response.json()
    assert body["total"] == 3
    assert body["page"] == 1
    assert body["size"] == 2
    assert [item["id"] for item in body["items"]] == [third, second]

    response = client.get("/api/expenses/my-history?page=2&size=2", headers=_auth_header(user.id))

    body = response.json()
    assert body["total"] == 3
    assert body["page"] == 2
    assert [item["id"] for item in body["items"]] == [first]


def test_history_includes_benefit_name_and_rejection_reason() -> None:
    user, benefit = _scenario("HistorialRechazo", "100.00")
    rejected_id = _insert_expense(
        user.id,
        benefit.id,
        amount="15.00",
        expense_date=date.today(),
        status="REJECTED",
        rejection_reason="Ticket ilegible",
    )

    response = client.get("/api/expenses/my-history", headers=_auth_header(user.id))

    assert response.status_code == 200
    body = response.json()["items"][0]
    assert body["id"] == rejected_id
    assert body["benefit_name"] == benefit.name
    assert body["rejection_reason"] == "Ticket ilegible"
    assert "attachments" not in body


def test_history_rejects_inverted_date_range() -> None:
    user, _ = _scenario("HistorialRango", "100.00")
    today = date.today()

    response = client.get(
        f"/api/expenses/my-history"
        f"?date_from={today.isoformat()}"
        f"&date_to={(today - timedelta(days=1)).isoformat()}",
        headers=_auth_header(user.id),
    )

    assert response.status_code == 400
    assert (
        response.json()["error"]["message"]
        == "La fecha de inicio no puede ser posterior a la fecha final"
    )


def test_expense_list_paginates_and_counts_by_status(admin_headers) -> None:
    user, benefit = _scenario("ListadoPaginacion", "100.00")
    today = date.today()
    approved_id = _insert_expense(
        user.id, benefit.id, amount="10.00", expense_date=today, status="APPROVED"
    )
    pending_id = _insert_expense(user.id, benefit.id, amount="20.00", expense_date=today)
    rejected_id = _insert_expense(
        user.id,
        benefit.id,
        amount="30.00",
        expense_date=today,
        status="REJECTED",
        rejection_reason="Ticket ilegible",
    )
    base_url = f"/api/expenses?user_id_filter={user.id}"

    first_page = client.get(f"{base_url}&page=1&size=2", headers=admin_headers)
    second_page = client.get(f"{base_url}&page=2&size=2", headers=admin_headers)

    assert first_page.status_code == 200
    assert second_page.status_code == 200

    body = first_page.json()
    assert body["page"] == 1
    assert body["size"] == 2
    assert body["total"] == 3
    assert body["counts"] == {"PENDING": 1, "APPROVED": 1, "REJECTED": 1, "ALL": 3}
    assert len(body["items"]) == 2
    assert len(second_page.json()["items"]) == 1

    page_ids = {item["id"] for item in body["items"]}
    page_ids |= {item["id"] for item in second_page.json()["items"]}
    assert page_ids == {approved_id, pending_id, rejected_id}


def test_expense_list_filters_by_status_and_keeps_counts(admin_headers) -> None:
    user, benefit = _scenario("ListadoEstado", "100.00")
    today = date.today()
    _insert_expense(user.id, benefit.id, amount="10.00", expense_date=today, status="APPROVED")
    pending_id = _insert_expense(user.id, benefit.id, amount="20.00", expense_date=today)

    response = client.get(
        f"/api/expenses?user_id_filter={user.id}&status_filter=PENDING&page=1&size=10",
        headers=admin_headers,
    )

    assert response.status_code == 200
    body = response.json()
    assert body["total"] == 1
    assert [item["id"] for item in body["items"]] == [pending_id]
    assert body["counts"] == {"PENDING": 1, "APPROVED": 1, "REJECTED": 0, "ALL": 2}


def test_history_rejects_invalid_status() -> None:
    user, _ = _scenario("HistorialStatusInvalido", "100.00")

    response = client.get(
        "/api/expenses/my-history?status=DRAFT", headers=_auth_header(user.id)
    )

    assert response.status_code == 422
