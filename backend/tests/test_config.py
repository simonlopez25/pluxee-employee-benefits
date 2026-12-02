from __future__ import annotations

import pytest
from pydantic import ValidationError

from app.core.config import Settings


def _settings(**overrides: object) -> Settings:
    values: dict[str, object] = {
        "app_env": "test",
        "host": "0.0.0.0",
        "port": 8000,
        "cors_origins": ["http://localhost:5173"],
        "jwt_secret": "s" * 32,
        "jwt_algorithm": "HS256",
        "jwt_expires_minutes": 60,
        "database_url": "postgresql://user:pass@localhost:5432/db",
        "db_host": "",
        "db_port": 0,
        "db_user": "",
        "db_password": "",
        "db_name": "",
    }
    values.update(overrides)
    return Settings(**values)


def test_database_url_is_enough() -> None:
    settings = _settings()

    assert settings.app_database_url.host == "localhost"


def test_db_parts_are_enough() -> None:
    settings = _settings(
        database_url="",
        db_host="db.example.com",
        db_port=5432,
        db_user="user",
        db_password="pass",
        db_name="db",
    )

    assert settings.app_database_url.host == "db.example.com"


def test_missing_database_configuration_fails_fast() -> None:
    with pytest.raises(ValidationError, match="Database is not configured"):
        _settings(database_url="")


def test_missing_db_password_fails_fast() -> None:
    with pytest.raises(ValidationError, match="DB_PASSWORD"):
        _settings(
            database_url="",
            db_host="db.example.com",
            db_port=5432,
            db_user="user",
            db_password="",
            db_name="db",
        )


def test_missing_db_port_fails_fast() -> None:
    with pytest.raises(ValidationError, match="DB_PORT"):
        _settings(
            database_url="",
            db_host="db.example.com",
            db_port=0,
            db_user="user",
            db_password="pass",
            db_name="db",
        )
