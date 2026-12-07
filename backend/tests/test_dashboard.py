import csv
import io
from datetime import UTC, date, datetime
from decimal import Decimal

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import delete, func, select, update

from app.core.database import SessionLocal
from app.main import app
from app.models import (
    Benefit,
    DepartmentBudget,
    EmployeeAssignment,
    Expense,
    ExpenseAllocation,
    GlobalBudget,
    Package,
    User,
)
from app.services.expense_export_service import HEADERS

client = TestClient(app)

TEST_PERIOD = date(2027, 6, 1)
EXPENSE_DATE = date(2027, 6, 10)
EMPTY_PERIOD = date(2030, 1, 1)
SEED_PERIOD = date(2026, 11, 1)
MARKER = "dashboard-test"


def _delete_test_rows() -> None:
    with SessionLocal() as db:
        db.execute(delete(Expense).where(Expense.description.like(f"%{MARKER}%")))
        db.execute(delete(Benefit).where(Benefit.name.like(f"{MARKER}%")))
        db.execute(
            delete(DepartmentBudget).where(
                DepartmentBudget.global_budget_id.in_(
                    select(GlobalBudget.id).where(GlobalBudget.period == TEST_PERIOD)
                )
            )
        )
        db.execute(delete(GlobalBudget).where(GlobalBudget.period == TEST_PERIOD))
        db.commit()


@pytest.fixture(autouse=True)
def clean_test_rows():
    _delete_test_rows()
    yield
    _delete_test_rows()


def _get_dashboard(period: date):
    return client.get("/api/dashboard", params={"period": period.isoformat()})


def _put_global(period: date, total_amount: str):
    return client.put(
        "/api/budgets/global",
        json={"period": period.isoformat(), "total_amount": total_amount},
    )


def _put_department(department_id: int, period: date, allocated_amount: str):
    return client.put(
        f"/api/budgets/departments/{department_id}",
        json={"period": period.isoformat(), "allocated_amount": allocated_amount},
    )


def _first_benefit_id() -> int:
    with SessionLocal() as db:
        return db.scalar(select(Benefit.id).order_by(Benefit.id).limit(1))


def _first_employee() -> tuple[int, int]:
    with SessionLocal() as db:
        row = db.execute(
            select(User.id, User.department_id)
            .where(User.role == "EMPLOYEE", User.is_active.is_(True))
            .order_by(User.id)
            .limit(1)
        ).one()
        return row.id, row.department_id


def _employee_with_package_id() -> int:
    with SessionLocal() as db:
        return db.scalar(
            select(EmployeeAssignment.user_id)
            .join(User, User.id == EmployeeAssignment.user_id)
            .join(Package, Package.id == EmployeeAssignment.package_id)
            .where(
                EmployeeAssignment.is_active.is_(True),
                Package.is_active.is_(True),
                User.is_active.is_(True),
                User.role == "EMPLOYEE",
            )
            .order_by(User.id)
            .limit(1)
        )


def _set_user_active(user_id: int, is_active: bool) -> None:
    with SessionLocal() as db:
        db.execute(
            update(User)
            .where(User.id == user_id)
            .values(is_active=is_active, deactivated_at=None if is_active else func.now())
        )
        db.commit()


def _add_expense(
    status: str,
    amount: str,
    description: str | None = None,
    benefit_id: int | None = None,
    user_id: int | None = None,
    created_at: datetime | None = None,
) -> None:
    with SessionLocal() as db:
        values = {
            "user_id": user_id or _first_employee()[0],
            "benefit_id": benefit_id or _first_benefit_id(),
            "amount": Decimal(amount),
            "expense_date": EXPENSE_DATE,
            "description": description or f"{MARKER} {status}",
            "status": status,
            "rejection_reason": "Motivo de prueba" if status == "REJECTED" else None,
        }
        if created_at is not None:
            values["created_at"] = created_at
        db.add(Expense(**values))
        db.commit()


def _add_inactive_benefit(name: str) -> int:
    with SessionLocal() as db:
        benefit = Benefit(
            name=f"{MARKER} {name}",
            description="Beneficio de prueba",
            is_active=False,
        )
        db.add(benefit)
        db.commit()
        return benefit.id


def _read_csv(response) -> list[list[str]]:
    text = response.content.decode("utf-8-sig")
    return list(csv.reader(io.StringIO(text), delimiter=";"))


def test_dashboard_requires_token(real_auth):
    response = client.get("/api/dashboard")
    assert response.status_code == 401, response.text
    assert response.json()["error"]["code"] == "missing_token"


def test_dashboard_forbidden_for_employee(real_auth, employee_headers):
    response = client.get("/api/dashboard", headers=employee_headers)
    assert response.status_code == 403, response.text
    assert response.json()["error"]["code"] == "forbidden_role"


def test_dashboard_defaults_to_current_month():
    response = client.get("/api/dashboard")
    assert response.status_code == 200, response.text
    assert response.json()["period"] == date.today().replace(day=1).isoformat()


def test_dashboard_invalid_period_returns_422():
    response = client.get("/api/dashboard", params={"period": "no-es-una-fecha"})
    assert response.status_code == 422, response.text


def test_dashboard_without_global_budget_reports_no_budget():
    response = _get_dashboard(EMPTY_PERIOD)
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["period"] == "2030-01-01"
    assert body["has_budget"] is False
    assert body["budget"] == {"global_amount": "0.00", "groups_count": 0}
    assert body["departments"] == []
    assert body["assigned"]["percent_of_budget"] == 0.0
    assert body["consumed"]["amount"] == "0.00"
    assert body["consumed"]["pending_count"] == 0
    assert all(item["amount"] == "0.00" for item in body["by_benefit"])


def test_dashboard_with_budget_reports_global_amount_and_departments():
    _, department_id = _first_employee()
    assert _put_global(TEST_PERIOD, "10000.00").status_code == 200
    assert _put_department(department_id, TEST_PERIOD, "2000.00").status_code == 200
    response = _get_dashboard(TEST_PERIOD)
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["has_budget"] is True
    assert body["budget"] == {"global_amount": "10000.00", "groups_count": 1}
    assert [item["department_id"] for item in body["departments"]] == [department_id]
    assert body["departments"][0]["allocated_amount"] == "2000.00"
    assert body["departments"][0]["consumed_amount"] == "0.00"
    expected_percent = round(float(Decimal(body["assigned"]["amount"]) / 10000 * 100), 2)
    assert body["assigned"]["percent_of_budget"] == expected_percent


def test_dashboard_consumption_adds_approved_and_pending_and_ignores_rejected():
    _, department_id = _first_employee()
    assert _put_global(TEST_PERIOD, "10000.00").status_code == 200
    assert _put_department(department_id, TEST_PERIOD, "2000.00").status_code == 200
    _add_expense("APPROVED", "100.00")
    _add_expense("PENDING", "40.00")
    _add_expense("REJECTED", "999.00")
    response = _get_dashboard(TEST_PERIOD)
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["consumed"] == {
        "amount": "140.00",
        "approved_amount": "100.00",
        "pending_amount": "40.00",
        "pending_count": 1,
    }
    by_benefit = {item["benefit_id"]: item["amount"] for item in body["by_benefit"]}
    assert by_benefit[_first_benefit_id()] == "140.00"
    assert body["departments"][0]["consumed_amount"] == "140.00"
    assert body["pending_total_count"] >= 1


def test_dashboard_consumed_matches_expense_allocations_for_seed_month():
    body = _get_dashboard(SEED_PERIOD).json()
    with SessionLocal() as db:
        allocated = db.scalar(
            select(func.coalesce(func.sum(ExpenseAllocation.amount), 0))
            .join(Expense, Expense.id == ExpenseAllocation.expense_id)
            .where(
                Expense.status.in_(["APPROVED", "PENDING"]),
                Expense.expense_date >= SEED_PERIOD,
                Expense.expense_date < date(2026, 12, 1),
            )
        )
    assert Decimal(body["consumed"]["amount"]) == allocated


def test_dashboard_inactive_benefit_appears_only_when_it_has_spending():
    with_spending = _add_inactive_benefit("con gasto")
    without_spending = _add_inactive_benefit("sin gasto")
    _add_expense("APPROVED", "10.00", benefit_id=with_spending)
    body = _get_dashboard(TEST_PERIOD).json()
    by_benefit = {item["benefit_id"]: item["amount"] for item in body["by_benefit"]}
    assert by_benefit[with_spending] == "10.00"
    assert without_spending not in by_benefit


def test_dashboard_pending_list_goes_from_oldest_to_newest():
    _add_expense(
        "PENDING",
        "10.00",
        description=f"{MARKER} reciente",
        created_at=datetime(2020, 1, 2, tzinfo=UTC),
    )
    _add_expense(
        "PENDING",
        "10.00",
        description=f"{MARKER} antiguo",
        created_at=datetime(2020, 1, 1, tzinfo=UTC),
    )
    body = client.get("/api/dashboard").json()
    assert [item["description"] for item in body["pending"][:2]] == [
        f"{MARKER} antiguo",
        f"{MARKER} reciente",
    ]


def test_dashboard_pending_list_is_limited_and_has_expected_fields():
    body = client.get("/api/dashboard").json()
    assert len(body["pending"]) <= 5
    assert len(body["pending"]) <= body["pending_total_count"]
    for item in body["pending"]:
        assert set(item) == {
            "expense_id",
            "description",
            "employee_name",
            "benefit_name",
            "amount",
            "expense_date",
        }


def test_dashboard_excludes_deactivated_employees():
    before = client.get("/api/dashboard").json()["employees"]
    user_id = _employee_with_package_id()
    _set_user_active(user_id, False)
    try:
        after = client.get("/api/dashboard").json()["employees"]
    finally:
        _set_user_active(user_id, True)
    assert after["with_package"] == before["with_package"] - 1
    assert after["total"] == before["total"] - 1


def test_export_requires_token(real_auth):
    response = client.get("/api/dashboard/expenses/export")
    assert response.status_code == 401, response.text


def test_export_forbidden_for_employee(real_auth, employee_headers):
    response = client.get("/api/dashboard/expenses/export", headers=employee_headers)
    assert response.status_code == 403, response.text


def test_export_returns_excel_friendly_csv_with_approved_expenses_by_default():
    _add_expense("APPROVED", "100.00", description=f"Menú, con comillas \" {MARKER}")
    _add_expense("PENDING", "40.00")
    _add_expense("REJECTED", "999.00")
    response = client.get(
        "/api/dashboard/expenses/export",
        params={"period": TEST_PERIOD.isoformat()},
    )
    assert response.status_code == 200, response.text
    assert response.content.startswith(b"\xef\xbb\xbf")
    assert response.headers["content-type"].startswith("text/csv")
    assert response.headers["content-disposition"] == 'attachment; filename="gastos_2027-06.csv"'
    rows = _read_csv(response)
    assert rows[0] == list(HEADERS)
    assert len(rows) == 2
    row = dict(zip(HEADERS, rows[1], strict=True))
    assert row["Importe"] == "100,00"
    assert row["Fecha del gasto"] == "10/06/2027"
    assert row["Estado"] == "Aprobado"
    assert row["Descripción"] == f"Menú, con comillas \" {MARKER}"
    assert row["Divisa"] != ""


def test_export_status_filter_includes_requested_statuses():
    _add_expense("APPROVED", "100.00")
    _add_expense("PENDING", "40.00")
    _add_expense("REJECTED", "999.00")
    response = client.get(
        "/api/dashboard/expenses/export",
        params=[
            ("period", TEST_PERIOD.isoformat()),
            ("status", "APPROVED"),
            ("status", "PENDING"),
        ],
    )
    rows = _read_csv(response)
    assert sorted(row[HEADERS.index("Estado")] for row in rows[1:]) == ["Aprobado", "Pendiente"]


def test_export_invalid_status_returns_422():
    response = client.get("/api/dashboard/expenses/export", params={"status": "CANCELLED"})
    assert response.status_code == 422, response.text


def test_export_filters_by_employee_and_benefit():
    user_id, _ = _first_employee()
    _add_expense("APPROVED", "100.00")
    params = {"period": TEST_PERIOD.isoformat()}
    own = client.get("/api/dashboard/expenses/export", params={**params, "user_id": user_id})
    other_user = client.get("/api/dashboard/expenses/export", params={**params, "user_id": 999999})
    benefit = client.get(
        "/api/dashboard/expenses/export",
        params={**params, "benefit_id": _first_benefit_id()},
    )
    other_benefit = client.get(
        "/api/dashboard/expenses/export",
        params={**params, "benefit_id": 999999},
    )
    assert len(_read_csv(own)) == 2
    assert len(_read_csv(other_user)) == 1
    assert len(_read_csv(benefit)) == 2
    assert len(_read_csv(other_benefit)) == 1


def test_export_without_results_returns_only_headers():
    response = client.get(
        "/api/dashboard/expenses/export",
        params={"period": EMPTY_PERIOD.isoformat()},
    )
    assert response.status_code == 200, response.text
    assert _read_csv(response) == [list(HEADERS)]


def test_export_neutralizes_spreadsheet_formulas():
    _add_expense("APPROVED", "10.00", description=f"=SUMA(1;1) {MARKER}")
    response = client.get(
        "/api/dashboard/expenses/export",
        params={"period": TEST_PERIOD.isoformat()},
    )
    rows = _read_csv(response)
    assert rows[1][HEADERS.index("Descripción")] == f"'=SUMA(1;1) {MARKER}"
