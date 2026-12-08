from __future__ import annotations

import time

import pytest
from fastapi.testclient import TestClient

from app.core import rate_limit
from app.core.config import settings

UNKNOWN_EMAIL = "nadie@pluxee.test"
TEST_EMAIL = "rate-limit-ok@pluxee.test"
TEST_PASSWORD = "Prueba123!"


@pytest.fixture(autouse=True)
def _cleanup_user(delete_users):
    delete_users(TEST_EMAIL)
    yield
    delete_users(TEST_EMAIL)


@pytest.fixture()
def limiter_on():
    previous = rate_limit.enabled
    rate_limit.enabled = True
    rate_limit.reset()
    yield
    rate_limit.enabled = previous
    rate_limit.reset()


def _login(client: TestClient, email: str = UNKNOWN_EMAIL):
    return client.post(
        "/api/login",
        json={"email": email, "password": TEST_PASSWORD},
    )


def test_rate_limit_is_disabled_during_tests() -> None:
    assert rate_limit.enabled is False


def test_login_below_limit_is_allowed(client: TestClient, limiter_on) -> None:
    for _ in range(settings.login_rate_limit - 1):
        response = _login(client)

    assert response.status_code == 401
    assert response.json()["error"]["code"] == "invalid_credentials"


def test_login_over_limit_returns_429(client: TestClient, limiter_on) -> None:
    for _ in range(settings.login_rate_limit):
        _login(client)

    response = _login(client)

    assert response.status_code == 429
    assert response.json()["error"]["code"] == "rate_limited"
    assert response.json()["error"]["message"] == rate_limit.RATE_LIMIT_MESSAGE


def test_rate_limit_counter_resets(client: TestClient, limiter_on) -> None:
    for _ in range(settings.login_rate_limit):
        _login(client)
    assert _login(client).status_code == 429

    rate_limit.reset()

    response = _login(client)
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "invalid_credentials"


def test_attempts_fall_out_of_the_window(client: TestClient, limiter_on) -> None:
    for _ in range(settings.login_rate_limit):
        _login(client)
    assert _login(client).status_code == 429

    # Envejece los intentos por encima de la ventana para probar el filtro.
    expired = time.monotonic() - settings.login_rate_window - 1
    for key in list(rate_limit._attempts):
        rate_limit._attempts[key] = [expired]

    response = _login(client)
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "invalid_credentials"


def test_successful_login_within_limit_returns_200(
    client: TestClient, limiter_on, user_factory
) -> None:
    user_factory(TEST_EMAIL)

    response = _login(client, TEST_EMAIL)

    assert response.status_code == 200
    assert "access_token" in response.json()
