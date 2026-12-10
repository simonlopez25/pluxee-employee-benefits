from __future__ import annotations

import uuid
from datetime import date
from decimal import Decimal

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import delete, func, select

from app.core.database import SessionLocal
from app.core.security import create_access_token, hash_password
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

pytestmark = pytest.mark.usefixtures("real_auth")

ADMIN_EMAIL = "test-admin-audit@pluxee.test"
EMPLOYEE_EMAIL = "test-employee-audit@pluxee.test"
EDITED_EMAIL = "edited.audit@pluxee.test"
TEST_USER_EMAILS = (ADMIN_EMAIL, EMPLOYEE_EMAIL, EDITED_EMAIL)
TEST_BUDGET_PERIODS = (
    date(2028, 1, 1),
    date(2028, 2, 1),
    date(2028, 3, 1),
    date(2028, 4, 1),
)
TEST_EXPENSE_PREFIX = "Test AuditHistory"
TEST_PERIOD = date.today().replace(day=1)
_PDF_BYTES = b"%PDF-1.4\n4 0 obj\n<<>>\nendobj\n%%EOF\n"


@pytest.fixture()
def seeded_admin_user() -> User:
    """Obtiene el usuario ADMIN sembrado en la BD."""
    with SessionLocal() as db:
        user = db.scalar(
            select(User).where(User.role == "ADMIN", User.is_active.is_(True)).limit(1)
        )
    assert user is not None, "No hay usuario ADMIN activo en la BD (¿falta el seed?)"
    return user


@pytest.fixture()
def admin_headers_seeded(seeded_admin_user: User) -> dict[str, str]:
    """Crea cabeceras de autorización para el admin sembrado."""
    token = create_access_token(seeded_admin_user.id, seeded_admin_user.role)
    return {"Authorization": f"Bearer {token}"}


def _cleanup_test_budgets() -> None:
    with SessionLocal() as db:
        gb_ids = select(GlobalBudget.id).where(GlobalBudget.period.in_(TEST_BUDGET_PERIODS))
        db.execute(
            delete(DepartmentBudget).where(DepartmentBudget.global_budget_id.in_(gb_ids))
        )
        db.execute(delete(GlobalBudget).where(GlobalBudget.period.in_(TEST_BUDGET_PERIODS)))
        db.commit()


def _cleanup_expense_scenario() -> None:
    with SessionLocal() as db:
        test_deps = select(Department.id).where(
            func.lower(Department.name).startswith(TEST_EXPENSE_PREFIX.lower())
        )
        test_users = select(User.id).where(
            func.lower(User.email).startswith("test-audit-expense")
        )
        test_pkgs = select(Package.id).where(
            func.lower(Package.name).startswith(TEST_EXPENSE_PREFIX.lower())
        )
        test_benefits = select(Benefit.id).where(
            func.lower(Benefit.name).startswith(TEST_EXPENSE_PREFIX.lower())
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
def cleanup_audit_test_data(delete_users):
    _cleanup_test_budgets()
    _cleanup_expense_scenario()
    delete_users(*TEST_USER_EMAILS)
    yield
    _cleanup_test_budgets()
    _cleanup_expense_scenario()
    delete_users(*TEST_USER_EMAILS)


@pytest.fixture()
def employee_user(user_factory) -> User:
    return user_factory(EMPLOYEE_EMAIL, full_name="Test Employee")


def _get_audit_logs(entity_type: str | None = None, action: str | None = None) -> list[AuditLog]:
    with SessionLocal() as db:
        statement = select(AuditLog)
        if entity_type:
            statement = statement.where(AuditLog.entity_type == entity_type)
        if action:
            statement = statement.where(AuditLog.action == action)
        statement = statement.order_by(AuditLog.created_at.desc(), AuditLog.id.desc())
        return list(db.scalars(statement).all())


def _get_expense_history(expense_id: int) -> list[ExpenseHistory]:
    with SessionLocal() as db:
        statement = (
            select(ExpenseHistory)
            .where(ExpenseHistory.expense_id == expense_id)
            .order_by(ExpenseHistory.created_at.desc(), ExpenseHistory.id.desc())
        )
        return list(db.scalars(statement).all())


def _create_expense_scenario(suffix: str) -> tuple[User, Benefit]:
    with SessionLocal() as db:
        gb = db.scalar(select(GlobalBudget).where(GlobalBudget.period == TEST_PERIOD))
        if gb is None:
            gb = GlobalBudget(period=TEST_PERIOD, amount=Decimal("10000.00"))
            db.add(gb)
            db.flush()

        dep = Department(name=f"{TEST_EXPENSE_PREFIX} {suffix}")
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
            full_name=f"{TEST_EXPENSE_PREFIX} {suffix}",
            email=f"test-audit-expense-{suffix.lower()}@pluxee.test",
            password_hash=hash_password("Prueba123!"),
            role="EMPLOYEE",
            department_id=dep.id,
            must_change_password=False,
            is_active=True,
        )
        benefit = Benefit(
            name=f"{TEST_EXPENSE_PREFIX} {suffix}",
            description=suffix,
            is_basic=True,
            is_active=True,
        )
        db.add_all([user, benefit])
        db.flush()

        package = Package(
            name=f"{TEST_EXPENSE_PREFIX} {suffix}",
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


def _post_expense(client: TestClient, user: User, benefit: Benefit) -> int:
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


def test_audit_logs_require_admin(
    client: TestClient, admin_headers_seeded: dict[str, str], employee_headers: dict[str, str]
) -> None:
    response = client.get("/api/audit-logs", headers=employee_headers)
    assert response.status_code == 403
    assert response.json()["error"]["code"] == "forbidden_role"

    response = client.get("/api/audit-logs", headers=admin_headers_seeded)
    assert response.status_code == 200


def test_audit_logs_pagination(
    client: TestClient, admin_headers_seeded: dict[str, str]
) -> None:
    response = client.get("/api/audit-logs?page=1&size=10", headers=admin_headers_seeded)
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    assert "total" in data
    assert "page" in data
    assert "size" in data


def test_audit_logs_filter_by_actor(
    client: TestClient, admin_headers_seeded: dict[str, str], seeded_admin_user: User
) -> None:
    response = client.get(
        f"/api/audit-logs?actor_id={seeded_admin_user.id}", headers=admin_headers_seeded
    )
    assert response.status_code == 200


def test_audit_logs_filter_by_entity(
    client: TestClient, admin_headers_seeded: dict[str, str]
) -> None:
    response = client.get("/api/audit-logs?entity_type=User", headers=admin_headers_seeded)
    assert response.status_code == 200


def test_audit_logs_filter_by_action(
    client: TestClient, admin_headers_seeded: dict[str, str]
) -> None:
    response = client.get("/api/audit-logs?action=CREATE", headers=admin_headers_seeded)
    assert response.status_code == 200


def test_audit_log_detail_requires_admin(
    client: TestClient, admin_headers_seeded: dict[str, str], employee_headers: dict[str, str]
) -> None:
    response = client.get("/api/audit-logs/1", headers=employee_headers)
    assert response.status_code == 403

    response = client.get("/api/audit-logs/999999", headers=admin_headers_seeded)
    assert response.status_code == 404


def test_create_user_creates_audit_log(
    client: TestClient, admin_headers_seeded: dict[str, str], seeded_admin_user: User
) -> None:
    """Crear un usuario genera un AuditLog con action=CREATE y after con los datos."""
    unique_email = f"test-audit-{uuid.uuid4().hex[:8]}@pluxee.test"
    initial_logs = _get_audit_logs(entity_type="User", action="CREATE")

    response = client.post(
        "/api/users",
        headers=admin_headers_seeded,
        json={
            "email": unique_email,
            "full_name": "Nuevo Usuario",
            "department_id": 1,
            "temporary_password": "Prueba12345!",
        },
    )

    assert response.status_code == 201, response.text
    user_id = response.json()["id"]

    logs = _get_audit_logs(entity_type="User", action="CREATE")
    assert len(logs) == len(initial_logs) + 1

    new_log = logs[0]
    assert new_log.entity_type == "User"
    assert new_log.action == "CREATE"
    assert new_log.actor_id == seeded_admin_user.id
    assert new_log.entity_id == user_id
    assert new_log.detail["before"] is None
    assert new_log.detail["after"]["id"] == user_id
    assert new_log.detail["after"]["email"] == unique_email
    assert new_log.detail["after"]["full_name"] == "Nuevo Usuario"
    assert new_log.detail["after"]["role"] == "EMPLOYEE"
    assert new_log.detail["after"]["department_id"] == 1
    assert new_log.detail["after"]["is_active"] is True


def test_update_user_creates_audit_log(
    client: TestClient,
    admin_headers_seeded: dict[str, str],
    seeded_admin_user: User,
    employee_user: User,
) -> None:
    """Actualizar un usuario genera un AuditLog con action=UPDATE y before/after."""
    initial_logs = _get_audit_logs(entity_type="User", action="UPDATE")

    response = client.patch(
        f"/api/users/{employee_user.id}",
        headers=admin_headers_seeded,
        json={"full_name": "Nombre Actualizado", "email": EDITED_EMAIL},
    )

    assert response.status_code == 200, response.text

    logs = _get_audit_logs(entity_type="User", action="UPDATE")
    assert len(logs) == len(initial_logs) + 1

    new_log = logs[0]
    assert new_log.entity_type == "User"
    assert new_log.action == "UPDATE"
    assert new_log.actor_id == seeded_admin_user.id
    assert new_log.entity_id == employee_user.id
    assert new_log.detail["before"]["full_name"] == "Test Employee"
    assert new_log.detail["before"]["email"] == EMPLOYEE_EMAIL
    assert new_log.detail["after"]["full_name"] == "Nombre Actualizado"
    assert new_log.detail["after"]["email"] == EDITED_EMAIL


def test_deactivate_user_creates_audit_log(
    client: TestClient,
    admin_headers_seeded: dict[str, str],
    seeded_admin_user: User,
    employee_user: User,
) -> None:
    """Desactivar un usuario genera un AuditLog con action=DEACTIVATE."""
    initial_logs = _get_audit_logs(entity_type="User", action="DEACTIVATE")

    response = client.patch(
        f"/api/users/{employee_user.id}/deactivate",
        headers=admin_headers_seeded,
    )

    assert response.status_code == 200, response.text

    logs = _get_audit_logs(entity_type="User", action="DEACTIVATE")
    assert len(logs) == len(initial_logs) + 1

    new_log = logs[0]
    assert new_log.entity_type == "User"
    assert new_log.action == "DEACTIVATE"
    assert new_log.actor_id == seeded_admin_user.id
    assert new_log.entity_id == employee_user.id
    assert new_log.detail["before"]["is_active"] is True
    assert new_log.detail["after"]["is_active"] is False
    assert "deactivated_at" in new_log.detail["after"]


def test_reactivate_user_creates_audit_log(
    client: TestClient,
    admin_headers_seeded: dict[str, str],
    seeded_admin_user: User,
    user_factory,
) -> None:
    """Reactivar un usuario genera un AuditLog con action=REACTIVATE."""
    inactive = user_factory(EMPLOYEE_EMAIL, is_active=False)
    initial_logs = _get_audit_logs(entity_type="User", action="REACTIVATE")

    response = client.patch(
        f"/api/users/{inactive.id}/reactivate",
        headers=admin_headers_seeded,
    )

    assert response.status_code == 200, response.text

    logs = _get_audit_logs(entity_type="User", action="REACTIVATE")
    assert len(logs) == len(initial_logs) + 1

    new_log = logs[0]
    assert new_log.entity_type == "User"
    assert new_log.action == "REACTIVATE"
    assert new_log.actor_id == seeded_admin_user.id
    assert new_log.entity_id == inactive.id
    assert new_log.detail["before"]["is_active"] is False
    assert new_log.detail["after"]["is_active"] is True
    assert new_log.detail["after"]["deactivated_at"] is None


def test_create_global_budget_creates_audit_log(
    client: TestClient, admin_headers_seeded: dict[str, str], seeded_admin_user: User
) -> None:
    """Crear un presupuesto global genera un AuditLog con action=CREATE."""
    period = TEST_BUDGET_PERIODS[0]
    initial_logs = _get_audit_logs(entity_type="GlobalBudget", action="CREATE")

    response = client.put(
        "/api/budgets/global",
        headers=admin_headers_seeded,
        json={"period": period.isoformat(), "total_amount": "10000.00"},
    )

    assert response.status_code == 200, response.text

    logs = _get_audit_logs(entity_type="GlobalBudget", action="CREATE")
    assert len(logs) == len(initial_logs) + 1

    new_log = logs[0]
    assert new_log.entity_type == "GlobalBudget"
    assert new_log.action == "CREATE"
    assert new_log.actor_id == seeded_admin_user.id
    assert new_log.detail["before"] is None
    assert new_log.detail["after"]["period"] == period.isoformat()
    assert new_log.detail["after"]["amount"] == "10000.00"


def test_update_global_budget_creates_audit_log(
    client: TestClient, admin_headers_seeded: dict[str, str], seeded_admin_user: User
) -> None:
    """Actualizar un presupuesto global genera un AuditLog con action=UPDATE."""
    period = TEST_BUDGET_PERIODS[1]
    client.put(
        "/api/budgets/global",
        headers=admin_headers_seeded,
        json={"period": period.isoformat(), "total_amount": "10000.00"},
    )

    initial_logs = _get_audit_logs(entity_type="GlobalBudget", action="UPDATE")

    response = client.put(
        "/api/budgets/global",
        headers=admin_headers_seeded,
        json={"period": period.isoformat(), "total_amount": "15000.00"},
    )

    assert response.status_code == 200, response.text

    logs = _get_audit_logs(entity_type="GlobalBudget", action="UPDATE")
    assert len(logs) == len(initial_logs) + 1

    new_log = logs[0]
    assert new_log.entity_type == "GlobalBudget"
    assert new_log.action == "UPDATE"
    assert new_log.actor_id == seeded_admin_user.id
    assert new_log.detail["before"]["amount"] == "10000.00"
    assert new_log.detail["after"]["amount"] == "15000.00"


def test_create_department_budget_creates_audit_log(
    client: TestClient, admin_headers_seeded: dict[str, str], seeded_admin_user: User
) -> None:
    """Crear un presupuesto de departamento genera un AuditLog con action=CREATE."""
    period = TEST_BUDGET_PERIODS[2]
    client.put(
        "/api/budgets/global",
        headers=admin_headers_seeded,
        json={"period": period.isoformat(), "total_amount": "10000.00"},
    )

    initial_logs = _get_audit_logs(entity_type="DepartmentBudget", action="CREATE")

    response = client.put(
        "/api/budgets/departments/1",
        headers=admin_headers_seeded,
        json={"period": period.isoformat(), "allocated_amount": "3000.00"},
    )

    assert response.status_code == 200, response.text

    logs = _get_audit_logs(entity_type="DepartmentBudget", action="CREATE")
    assert len(logs) == len(initial_logs) + 1

    new_log = logs[0]
    assert new_log.entity_type == "DepartmentBudget"
    assert new_log.action == "CREATE"
    assert new_log.actor_id == seeded_admin_user.id
    assert new_log.detail["before"] is None
    assert new_log.detail["after"]["global_budget_id"] is not None
    assert new_log.detail["after"]["department_id"] == 1
    assert new_log.detail["after"]["amount"] == "3000.00"


def test_update_department_budget_creates_audit_log(
    client: TestClient, admin_headers_seeded: dict[str, str], seeded_admin_user: User
) -> None:
    """Actualizar un presupuesto de departamento genera un AuditLog con action=UPDATE."""
    period = TEST_BUDGET_PERIODS[3]
    client.put(
        "/api/budgets/global",
        headers=admin_headers_seeded,
        json={"period": period.isoformat(), "total_amount": "10000.00"},
    )
    client.put(
        "/api/budgets/departments/1",
        headers=admin_headers_seeded,
        json={"period": period.isoformat(), "allocated_amount": "3000.00"},
    )

    initial_logs = _get_audit_logs(entity_type="DepartmentBudget", action="UPDATE")

    response = client.put(
        "/api/budgets/departments/1",
        headers=admin_headers_seeded,
        json={"period": period.isoformat(), "allocated_amount": "5000.00"},
    )

    assert response.status_code == 200, response.text

    logs = _get_audit_logs(entity_type="DepartmentBudget", action="UPDATE")
    assert len(logs) == len(initial_logs) + 1

    new_log = logs[0]
    assert new_log.entity_type == "DepartmentBudget"
    assert new_log.action == "UPDATE"
    assert new_log.actor_id == seeded_admin_user.id
    assert new_log.detail["before"]["amount"] == "3000.00"
    assert new_log.detail["after"]["amount"] == "5000.00"


def test_create_expense_creates_initial_history(client: TestClient) -> None:
    """Crear un gasto genera ExpenseHistory inicial con previous_status=None y PENDING."""
    user, benefit = _create_expense_scenario("Create")

    expense_id = _post_expense(client, user, benefit)

    history = _get_expense_history(expense_id)
    assert len(history) == 1

    first_entry = history[0]
    assert first_entry.new_status == "PENDING"
    assert first_entry.previous_status is None
    assert first_entry.reason is None
    assert first_entry.actor_id == user.id


def test_approve_expense_creates_history_transition(
    client: TestClient, admin_headers_seeded: dict[str, str], seeded_admin_user: User
) -> None:
    """Aprobar un gasto genera ExpenseHistory con transición PENDING -> APPROVED."""
    user, benefit = _create_expense_scenario("Approve")
    expense_id = _post_expense(client, user, benefit)

    initial_history = _get_expense_history(expense_id)
    assert len(initial_history) == 1

    response = client.patch(
        f"/api/expenses/{expense_id}/approve",
        headers=admin_headers_seeded,
        json={"reason": "Aprobado por admin"},
    )

    assert response.status_code == 200, response.text

    history = _get_expense_history(expense_id)
    assert len(history) == 2

    new_entry = history[0]
    assert new_entry.new_status == "APPROVED"
    assert new_entry.previous_status == "PENDING"
    assert new_entry.reason == "Aprobado por admin"
    assert new_entry.actor_id == seeded_admin_user.id


def test_reject_expense_creates_history_transition(
    client: TestClient, admin_headers_seeded: dict[str, str], seeded_admin_user: User
) -> None:
    """Rechazar un gasto genera ExpenseHistory con transición PENDING -> REJECTED."""
    user, benefit = _create_expense_scenario("Reject")
    expense_id = _post_expense(client, user, benefit)

    initial_history = _get_expense_history(expense_id)
    assert len(initial_history) == 1

    response = client.patch(
        f"/api/expenses/{expense_id}/reject",
        headers=admin_headers_seeded,
        json={"reason": "Falta justificante"},
    )

    assert response.status_code == 200, response.text

    history = _get_expense_history(expense_id)
    assert len(history) == 2

    new_entry = history[0]
    assert new_entry.new_status == "REJECTED"
    assert new_entry.previous_status == "PENDING"
    assert new_entry.reason == "Falta justificante"
    assert new_entry.actor_id == seeded_admin_user.id


def test_employee_cannot_access_audit_logs(
    client: TestClient, employee_headers: dict[str, str]
) -> None:
    """Un empleado no puede acceder a los logs de auditoría (403)."""
    response = client.get("/api/audit-logs", headers=employee_headers)
    assert response.status_code == 403
    assert response.json()["error"]["code"] == "forbidden_role"
