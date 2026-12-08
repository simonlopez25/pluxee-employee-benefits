import pytest
from fastapi.testclient import TestClient

from app.main import app

pytestmark = pytest.mark.usefixtures("real_auth")

client = TestClient(app)


def test_audit_logs_require_admin(admin_headers, employee_headers):
    response = client.get("/api/audit-logs", headers=employee_headers)
    assert response.status_code == 403
    assert response.json()["error"]["code"] == "forbidden_role"

    response = client.get("/api/audit-logs", headers=admin_headers)
    assert response.status_code == 200


def test_audit_logs_pagination(admin_headers):
    response = client.get("/api/audit-logs?page=1&size=10", headers=admin_headers)
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    assert "total" in data
    assert "page" in data
    assert "size" in data


def test_audit_logs_filter_by_actor(admin_headers):
    response = client.get("/api/audit-logs?actor=admin", headers=admin_headers)
    assert response.status_code == 200


def test_audit_logs_filter_by_entity(admin_headers):
    response = client.get("/api/audit-logs?entity=user", headers=admin_headers)
    assert response.status_code == 200


def test_audit_logs_filter_by_action(admin_headers):
    response = client.get("/api/audit-logs?action=create", headers=admin_headers)
    assert response.status_code == 200


def test_audit_log_detail_requires_admin(admin_headers, employee_headers):
    response = client.get("/api/audit-logs/1", headers=employee_headers)
    assert response.status_code == 403

    response = client.get("/api/audit-logs/999999", headers=admin_headers)
    assert response.status_code == 404
