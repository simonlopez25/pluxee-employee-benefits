from __future__ import annotations

from app.models.user import User
from app.schemas.auth import UserPublic


def to_public(user: User) -> UserPublic:
    return UserPublic.model_validate(user)
