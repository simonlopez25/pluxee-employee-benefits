from __future__ import annotations

from fastapi import HTTPException
from fastapi.testclient import TestClient

from app.main import create_app


def _client() -> TestClient:
    app = create_app()

    @app.get("/boom")
    def boom() -> None:
        raise RuntimeError("boom")

    @app.get("/teapot")
    def teapot() -> None:
        raise HTTPException(status_code=418, detail="teapot")

    return TestClient(app, raise_server_exceptions=False)


def test_unhandled_exception_returns_structured_500() -> None:
    response = _client().get("/boom")

    assert response.status_code == 500
    assert response.json() == {
        "error": {"code": "internal_error", "message": "Error interno del servidor"}
    }


def test_http_exception_is_not_masked_by_generic_handler() -> None:
    response = _client().get("/teapot")

    assert response.status_code == 418
    assert response.json() == {"detail": "teapot"}
