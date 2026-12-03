from __future__ import annotations

from datetime import date
from decimal import Decimal

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import delete, select

from app.core.database import SessionLocal
from app.main import app
from app.models import Department, DepartmentBudget, EmployeeAssignment, GlobalBudget, Package, User

client = TestClient(app)

TEST_DEPARTMENT = "Test ASG Ventas"
TEST_EMAIL = "@test-asg.pluxee.test"


def _delete_test_data() -> None:
    with SessionLocal() as db:
        departments = select(Department.id).where(Department.name == TEST_DEPARTMENT)
        users = select(User.id).where(User.email.endswith(TEST_EMAIL))
        db.execute(delete(EmployeeAssignment).where(EmployeeAssignment.user_id.in_(users)))
        db.execute(delete(Package).where(Package.department_id.in_(departments)))
        db.execute(delete(DepartmentBudget).where(DepartmentBudget.department_id.in_(departments)))
        db.execute(delete(User).where(User.id.in_(users)))
        db.execute(delete(Department).where(Department.id.in_(departments)))
        db.commit()


def _create_employee(db, department_id: int, name: str, is_active: bool = True) -> None:
    db.add(
        User(
            department_id=department_id,
            full_name=name,
            email=f"{name.lower()}{TEST_EMAIL}",
            password_hash="test",
            role="EMPLOYEE",
            must_change_password=False,
            is_active=is_active,
        )
    )


@pytest.fixture
def scenario():
    _delete_test_data()
    with SessionLocal() as db:
        period = date.today().replace(day=1)
        global_budget = db.scalar(select(GlobalBudget).where(GlobalBudget.period == period))
        created_global_budget = global_budget is None
        if created_global_budget:
            global_budget = GlobalBudget(period=period, amount=Decimal("100000"))
            db.add(global_budget)
            db.flush()

        department = Department(name=TEST_DEPARTMENT)
        db.add(department)
        db.flush()
        _create_employee(db, department.id, "Ana")
        _create_employee(db, department.id, "Luis")
        _create_employee(db, department.id, "Baja", is_active=False)
        package = Package(name="Comida", default_amount=Decimal("100"), department_id=department.id)
        budget = DepartmentBudget(
            global_budget_id=global_budget.id, department_id=department.id, amount=Decimal("1000")
        )
        db.add_all([package, budget])
        db.commit()
        ids = {"department": department.id, "package": package.id, "budget": budget.id}
    yield ids
    _delete_test_data()
    if created_global_budget:
        with SessionLocal() as db:
            db.execute(delete(GlobalBudget).where(GlobalBudget.period == period))
            db.commit()


def _set_budget(budget_id: int, amount: str) -> None:
    with SessionLocal() as db:
        db.get(DepartmentBudget, budget_id).amount = Decimal(amount)
        db.commit()

def _deactivate_package(package_id: int) -> None:
    with SessionLocal() as db:
        db.get(Package, package_id).is_active = False
        db.commit()

def _list(package_id: int) -> list[dict]:
    return client.get(f"/api/packages/{package_id}/assignments").json()


def _assign(package_id: int):
    return client.post(f"/api/packages/{package_id}/assignments")


def _update(assignment_id: int, amount: str):
    return client.patch(
        f"/api/employee-assignments/{assignment_id}", json={"assigned_amount": amount}
    )


def test_list_shows_only_active_employees_unassigned(scenario) -> None:
    rows = _list(scenario["package"])

    assert [row["full_name"] for row in rows] == ["Ana", "Luis"]
    assert all(row["status"] == "UNASSIGNED" for row in rows)


def test_assign_gives_package_to_active_employees(scenario) -> None:
    response = _assign(scenario["package"])

    assert response.status_code == 200
    assert response.json()["assigned_count"] == 2
    assert all(row["status"] == "ASSIGNED" for row in _list(scenario["package"]))


def test_assign_again_only_reaches_new_employee(scenario) -> None:
    _assign(scenario["package"])
    with SessionLocal() as db:
        _create_employee(db, scenario["department"], "Sara")
        db.commit()

    response = _assign(scenario["package"])

    assert response.json()["assigned_count"] == 1
    assert response.json()["already_assigned_count"] == 2


def test_assign_without_enough_budget_assigns_nobody(scenario) -> None:
    _set_budget(scenario["budget"], "150")

    response = _assign(scenario["package"])

    assert response.status_code == 409
    assert all(row["status"] == "UNASSIGNED" for row in _list(scenario["package"]))


def test_assign_nonexistent_package_returns_404() -> None:
    assert _assign(999999999).status_code == 404


def test_update_amount_only_changes_that_employee(scenario) -> None:
    _assign(scenario["package"])
    ana, _ = _list(scenario["package"])

    response = _update(ana["assignment_id"], "30")

    assert response.status_code == 200
    ana_after, luis_after = _list(scenario["package"])
    assert Decimal(ana_after["assigned_amount"]) == Decimal("30")
    assert Decimal(luis_after["assigned_amount"]) == Decimal("100")


def test_update_amount_over_budget_returns_409(scenario) -> None:
    _set_budget(scenario["budget"], "250")
    _assign(scenario["package"])
    ana, _ = _list(scenario["package"])

    assert _update(ana["assignment_id"], "200").status_code == 409


def test_update_with_negative_amount_returns_422() -> None:
    assert _update(1, "-1").status_code == 422

def test_assign_inactive_package_returns_409(scenario) -> None:
    _deactivate_package(scenario["package"])

    assert _assign(scenario["package"]).status_code == 409


def test_update_amount_of_inactive_package_returns_409(scenario) -> None:
    _assign(scenario["package"])
    ana, _ = _list(scenario["package"])
    _deactivate_package(scenario["package"])

    assert _update(ana["assignment_id"], "50").status_code == 409


def test_update_nonexistent_assignment_returns_404() -> None:
    assert _update(999999999, "50").status_code == 404
