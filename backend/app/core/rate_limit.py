from __future__ import annotations

import time
from collections import defaultdict

from app.core.config import settings
from app.core.errors import AppError

RATE_LIMIT_MESSAGE = (
    "Demasiados intentos de inicio de sesión. Inténtalo de nuevo en unos segundos."
)
RATE_LIMIT_CODE = "rate_limited"

enabled: bool = settings.app_env != "test"

_attempts: dict[str, list[float]] = defaultdict(list)


def reset() -> None:
    _attempts.clear()


def enforce(key: str) -> None:
    if not enabled:
        return

    now = time.monotonic()
    window = settings.login_rate_window
    recent = [t for t in _attempts[key] if now - t < window]

    if len(recent) >= settings.login_rate_limit:
        _attempts[key] = recent
        raise AppError(
            RATE_LIMIT_MESSAGE,
            status_code=429,
            code=RATE_LIMIT_CODE,
        )

    recent.append(now)
    _attempts[key] = recent
