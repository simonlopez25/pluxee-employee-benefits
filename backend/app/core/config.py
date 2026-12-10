from __future__ import annotations

from pathlib import Path
from typing import Annotated, Literal

from pydantic import SecretStr, field_validator, model_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict
from sqlalchemy.engine import URL, make_url

BACKEND_ROOT = Path(__file__).resolve().parents[2]

JwtAlgorithm = Literal["HS256", "HS384", "HS512"]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=BACKEND_ROOT / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_env: str
    host: str
    port: int
    cors_origins: Annotated[list[str], NoDecode]

    jwt_secret: SecretStr
    jwt_algorithm: JwtAlgorithm
    jwt_expires_minutes: int
    login_rate_limit: int = 5
    login_rate_window: int = 60

    database_url: str = ""
    database_url_unpooled: str = ""

    db_host: str = ""
    db_port: int = 0
    db_user: str = ""
    db_password: SecretStr = SecretStr("")
    db_name: str = ""

    # Vercel limita cada petición a 4.5 MB: 3 x 1.5 MB ya deja margen para
    # el multipart, y el total se comprueba aparte para fallar con un 400
    # amable en lugar de un 413 opaco.
    upload_max_bytes: int = 1_572_864  # 1,5 MB por justificante
    upload_max_total_bytes: int = 4 * 1024 * 1024  # 4 MB por gasto
    upload_max_files: int = 3

    api_prefix: str = "/api"
    app_version: str = "0.1.0"
    log_level: str = "INFO"
    docs_enabled: bool = True
    bcrypt_rounds: int = 12
    cors_methods: list[str] = ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"]
    cors_headers: list[str] = ["Accept", "Authorization", "Content-Type"]
    upload_dir: str = "/tmp/uploads"  # noqa: S108

    @field_validator("cors_origins", mode="before")
    @classmethod
    def _split_cors_origins(cls, value: object) -> object:
        if isinstance(value, str):
            return [origin.strip() for origin in value.split(",") if origin.strip()]
        return value

    @model_validator(mode="after")
    def validate_settings(self) -> Settings:
        if len(self.jwt_secret.get_secret_value()) < 32:
            raise ValueError("JWT_SECRET must be at least 32 characters long")
        if self.login_rate_limit < 1:
            raise ValueError("LOGIN_RATE_LIMIT must be a positive number")
        if self.login_rate_window < 1:
            raise ValueError("LOGIN_RATE_WINDOW must be a positive number")
        if self.jwt_expires_minutes < 1:
            raise ValueError("JWT_EXPIRES_MINUTES must be a positive number")
        if self.bcrypt_rounds < 4:
            raise ValueError("BCRYPT_ROUNDS must be at least 4")
        if not self.database_url.strip():
            missing = [
                name
                for name, value in (
                    ("DB_HOST", self.db_host),
                    ("DB_USER", self.db_user),
                    ("DB_PASSWORD", self.db_password.get_secret_value()),
                    ("DB_NAME", self.db_name),
                )
                if not value
            ]
            if self.db_port <= 0:
                missing.append("DB_PORT")
            if missing:
                raise ValueError(
                    "Database is not configured: set DATABASE_URL or " + ", ".join(missing)
                )
        return self

    @staticmethod
    def _to_engine_url(raw: str) -> URL:
        url = make_url(raw)
        if url.drivername in {"postgresql", "postgres"}:
            url = url.set(drivername="postgresql+psycopg")
        if (url.host or "").endswith("neon.tech") and "sslmode" not in url.query:
            url = url.set(query={**url.query, "sslmode": "require"})
        return url

    @property
    def app_database_url(self) -> URL:
        raw = self.database_url.strip()
        if not raw:
            return URL.create(
                "postgresql+psycopg",
                username=self.db_user,
                password=self.db_password.get_secret_value(),
                host=self.db_host,
                port=self.db_port,
                database=self.db_name,
            )
        return self._to_engine_url(raw)

    @property
    def migration_database_url(self) -> URL:
        raw = self.database_url_unpooled.strip() or self.database_url.strip()
        if not raw:
            return self.app_database_url
        return self._to_engine_url(raw)


settings = Settings()
