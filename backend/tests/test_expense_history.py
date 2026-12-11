from __future__ import annotations

from datetime import date
from decimal import Decimal

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import delete, func, select

from app.core.database import SessionLocal
from app.core.security import create_access_token, hash_password
from app.models import (
    Attachment,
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

pytestmark = pytest.mark.usefixtures("real_auth")

TEST_NAME_PREFIX = "Test ExpHistory"
TEST_PERIOD = date.today().replace(day=1)
_PDF_BYTES = b"%PDF-1.4\n4 0 obj\n<<>>\nendobj\n%%EOF\n"


def _delete_test_data() -> None:
    with SessionLocal() as db:
        test_deps = select(Department.id).where(
            func.lower(Department.name).startswith(TEST_NAME_PREFIX.lower())
        )
        test_users = select(User.id).where(
            func.lower(User.email).startswith("test-exphistory")
        )
        test_pkgs = select(Package.id).where(
            func.lower(Package.name).startswith(TEST_NAME_PREFIX.lower())
        )
        test_benefits = select(Benefit.id).where(
            func.lower(Benefit.name).startswith(TEST_NAME_PREFIX.lower())
        )
        expense_ids = select(Expense.id).where(Expense.user_id.in_(test_users))

        db.execute(delete(ExpenseHistory).where(ExpenseHistory.expense_id.in_(expense_ids)))
        db.execute(
            delete(ExpenseAllocation).where(ExpenseAllocation.expense_id.in_(expense_ids))
        )
        db.execute(delete(Attachment).where(Attachment.expense_id.in_(expense_ids)))
        db.execute(delete(Expense).where(Expense.user_id.in_(test_users)))
        db.execute(
            delete(EmployeeAssignment).where(EmployeeAssignment.user_id.in_(test_users))
        )
        db.execute(
            delete(DepartmentBudget).where(DepartmentBudget.department_id.in_(test_deps))
        )
        db.execute(delete(PackageBenefit).where(PackageBenefit.package_id.in_(test_pkgs)))
        db.execute(delete(Package).where(Package.id.in_(test_pkgs)))
        db.execute(delete(Benefit).where(Benefit.id.in_(test_benefits)))
        db.execute(delete(User).where(User.id.in_(test_users)))
        db.execute(delete(Department).where(Department.id.in_(test_deps)))
        db.commit()


@pytest.fixture(autouse=True)
def clean_test_data():
    _delete_test_data()
    yield
    _delete_test_data()


def _scenario(suffix: str) -> tuple[User, Benefit]:
    with SessionLocal() as db:
        gb = db.scalar(select(GlobalBudget).where(GlobalBudget.period == TEST_PERIOD))
        if gb is None:
            gb = GlobalBudget(period=TEST_PERIOD, amount=Decimal("10000.00"))
            db.add(gb)
            db.flush()

        dep = Department(name=f"{TEST_NAME_PREFIX} {suffix}")
        db.add(dep)
        db.flush()

        db.add(
            DepartmentBudget(
                global_budget_id=gb.id,
                department_id=dep.id,
                amount=Decimal("500.00"),
            )
        )
        user = User(
            full_name=f"{TEST_NAME_PREFIX} {suffix}",
            email=f"test-exphistory-{suffix.lower()}@pluxee.test",
            password_hash=hash_password("Prueba123!"),
            role="EMPLOYEE",
            department_id=dep.id,
            must_change_password=False,
            is_active=True,
        )
        benefit = Benefit(
            name=f"{TEST_NAME_PREFIX} {suffix}",
            description=suffix,
            is_basic=True,
            is_active=True,
        )
        db.add_all([user, benefit])
        db.flush()

        package = Package(
            name=f"{TEST_NAME_PREFIX} {suffix}",
            default_amount=Decimal("200.00"),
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
                assigned_amount=Decimal("200.00"),
                is_active=True,
            )
        )
        db.commit()
        return user, benefit


def _create_expense(client: TestClient, suffix: str) -> int:
    user, benefit = _scenario(suffix)
    token = create_access_token(user.id, user.role)
    headers = {"Authorization": f"Bearer {token}"}
    payload = {
        "benefit_id": str(benefit.id),
        "amount": "50.00",
        "expense_date": date.today().isoformat(),
        "description": "Test expense",
    }
    files = [("files", ("ticket.pdf", _PDF_BYTES, "application/pdf"))]
    response = client.post("/api/expenses", data=payload, files=files, headers=headers)
    assert response.status_code == 201, response.text
    return response.json()["id"]


def test_expense_history_requires_admin(
    client: TestClient, admin_headers: dict[str, str], employee_headers: dict[str, str]
) -> None:
    response = client.get("/api/expenses/1/history", headers=employee_headers)
    assert response.status_code == 403
    assert response.json()["error"]["code"] == "forbidden_role"

    response = client.get("/api/expenses/1/history", headers=admin_headers)
    assert response.status_code in (200, 404)


def test_expense_history_returns_chronological_order(
    client: TestClient, admin_headers: dict[str, str]
) -> None:
    expense_id = _create_expense(client, "Order")

    client.patch(
        f"/api/expenses/{expense_id}/approve",
        headers=admin_headers,
        json={"reason": "Aprobado"},
    )

    response = client.get(f"/api/expenses/{expense_id}/history", headers=admin_headers)
    assert response.status_code == 200
    history = response.json()
    assert len(history) == 2
    assert history[0]["created_at"] >= history[1]["created_at"]
    assert history[0]["new_status"] == "APPROVED"
    assert history[1]["new_status"] == "PENDING"


def test_expense_history_includes_actor_info(
    client: TestClient, admin_headers: dict[str, str]
) -> None:
    expense_id = _create_expense(client, "Actor")

    response = client.get(f"/api/expenses/{expense_id}/history", headers=admin_headers)
    assert response.status_code == 200
    history = response.json()
    assert len(history) == 1
    for entry in history:
        assert entry["actor_full_name"]
        assert entry["actor_role"] == "EMPLOYEE"
        assert "previous_status" in entry
        assert "new_status" in entry


def test_create_expense_creates_initial_history(
    client: TestClient, admin_headers: dict[str, str]
) -> None:
    expense_id = _create_expense(client, "Initial")

    history_response = client.get(f"/api/expenses/{expense_id}/history", headers=admin_headers)
    assert history_response.status_code == 200
    history = history_response.json()
    assert len(history) == 1
    first_entry = history[0]
    assert first_entry["new_status"] == "PENDING"
    assert first_entry["previous_status"] is None


def test_approve_expense_adds_history_entry(
    client: TestClient, admin_headers: dict[str, str]
) -> None:
    expense_id = _create_expense(client, "Approve")

    history_before = client.get(f"/api/expenses/{expense_id}/history", headers=admin_headers)
    assert history_before.status_code == 200
    initial_count = len(history_before.json())

    response = client.patch(
        f"/api/expenses/{expense_id}/approve",
        headers=admin_headers,
        json={"reason": "Aprobado"},
    )
    assert response.status_code == 200

    history_after = client.get(f"/api/expenses/{expense_id}/history", headers=admin_headers)
    assert history_after.status_code == 200
    history = history_after.json()
    assert len(history) == initial_count + 1

    new_entry = history[0]
    assert new_entry["new_status"] == "APPROVED"
    assert new_entry["previous_status"] == "PENDING"
    assert new_entry["reason"] == "Aprobado"
    assert new_entry["actor_full_name"]
    assert new_entry["actor_role"] == "ADMIN"


def test_reject_expense_adds_history_entry(
    client: TestClient, admin_headers: dict[str, str]
) -> None:
    expense_id = _create_expense(client, "Reject")

    history_before = client.get(f"/api/expenses/{expense_id}/history", headers=admin_headers)
    assert history_before.status_code == 200
    initial_count = len(history_before.json())

    response = client.patch(
        f"/api/expenses/{expense_id}/reject",
        headers=admin_headers,
        json={"reason": "Rechazado por falta de justificante"},
    )
    assert response.status_code == 200

    history_after = client.get(f"/api/expenses/{expense_id}/history", headers=admin_headers)
    assert history_after.status_code == 200
    history = history_after.json()
    assert len(history) == initial_count + 1

    new_entry = history[0]
    assert new_entry["new_status"] == "REJECTED"
    assert new_entry["previous_status"] == "PENDING"
    assert new_entry["reason"] == "Rechazado por falta de justificante"
    assert new_entry["actor_full_name"]
    assert new_entry["actor_role"] == "ADMIN"


def test_expense_history_includes_rejection_reason(
    client: TestClient, admin_headers: dict[str, str]
) -> None:
    expense_id = _create_expense(client, "RejReason")

    client.patch(
        f"/api/expenses/{expense_id}/reject",
        headers=admin_headers,
        json={"reason": "Sin factura"},
    )

    history_response = client.get(f"/api/expenses/{expense_id}/history", headers=admin_headers)
    assert history_response.status_code == 200
    history = history_response.json()

    reject_entry = next(e for e in history if e["new_status"] == "REJECTED")
    assert reject_entry["reason"] == "Sin factura"


def test_expense_history_includes_approval_reason(
    client: TestClient, admin_headers: dict[str, str]
) -> None:
    expense_id = _create_expense(client, "AppReason")

    client.patch(
        f"/api/expenses/{expense_id}/approve",
        headers=admin_headers,
        json={"reason": "Todo correcto"},
    )

    history_response = client.get(f"/api/expenses/{expense_id}/history", headers=admin_headers)
    assert history_response.status_code == 200
    history = history_response.json()

    approve_entry = next(e for e in history if e["new_status"] == "APPROVED")
    assert approve_entry["reason"] == "Todo correcto"
