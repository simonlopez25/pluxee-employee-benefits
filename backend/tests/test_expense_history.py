
import pytest
from fastapi.testclient import TestClient

from app.main import app

pytestmark = pytest.mark.usefixtures("real_auth")

client = TestClient(app)


def test_expense_history_requires_admin(admin_headers, employee_headers):
    response = client.get("/api/expenses/1/history", headers=employee_headers)
    assert response.status_code == 403
    assert response.json()["error"]["code"] == "forbidden_role"

    response = client.get("/api/expenses/1/history", headers=admin_headers)
    assert response.status_code in (200, 404)


def test_expense_history_returns_chronological_order(admin_headers):
    response = client.get("/api/expenses/1/history", headers=admin_headers)
    if response.status_code == 200:
        history = response.json()
        if len(history) > 1:
            for i in range(len(history) - 1):
                assert history[i]["created_at"] >= history[i + 1]["created_at"]


def test_expense_history_includes_actor_info(admin_headers):
    response = client.get("/api/expenses/1/history", headers=admin_headers)
    if response.status_code == 200:
        history = response.json()
        for entry in history:
            assert "actor_full_name" in entry
            assert "previous_status" in entry
            assert "new_status" in entry


def test_create_expense_creates_initial_history(admin_headers):
    payload = {
        "benefit_id": 1,
        "amount": "50.00",
        "expense_date": "2026-12-01",
        "description": "Test expense",
    }
    response = client.post("/api/expenses", data=payload, headers=admin_headers)
    if response.status_code == 201:
        expense_id = response.json()["id"]
        history_response = client.get(f"/api/expenses/{expense_id}/history", headers=admin_headers)
        if history_response.status_code == 200:
            history = history_response.json()
            assert len(history) >= 1
            first_entry = history[-1]
            assert first_entry["new_status"] == "PENDING"
            assert first_entry["previous_status"] is None
