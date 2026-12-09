from __future__ import annotations

import os
from collections.abc import Callable
from pathlib import Path

import pytest
from dotenv import load_dotenv
from fastapi.testclient import TestClient
from sqlalchemy import or_, select

BACKEND_ROOT = Path(__file__).resolve().parents[1]
TEST_ENV_FILE = BACKEND_ROOT / ".env.test"
APP_ENV_FILE = BACKEND_ROOT / ".env"


def _env_value(path: Path, key: str) -> str:
    if not path.is_file():
        return ""
    for line in path.read_text(encoding="utf-8").splitlines():
        name, separator, value = line.partition("=")
        if separator and name.strip() == key:
            return value.strip()
    return ""


if not TEST_ENV_FILE.is_file():
    project_id = os.environ.get("NEON_PROJECT_ID", "fancy-glitter-51900277")
    raise pytest.UsageError(
        "backend/.env.test not found: run 'neon env pull --project-id "
        f"{project_id} --branch tests --file backend/.env.test' "
        "from the repository root"
    )

load_dotenv(TEST_ENV_FILE, override=True)

os.environ["APP_ENV"] = "test"

if not os.environ.get("DATABASE_URL"):
    raise pytest.UsageError("backend/.env.test must define DATABASE_URL")

if os.environ["DATABASE_URL"] == _env_value(APP_ENV_FILE, "DATABASE_URL"):
    raise pytest.UsageError(
        "backend/.env.test points to the same database as backend/.env: "
        "tests must run against the Neon 'tests' branch"
    )

from app.core.database import SessionLocal, engine
from app.core.security import create_access_token, get_current_user, hash_password
from app.main import app
from app.models.attachment import Attachment
from app.models.audit_log import AuditLog
from app.models.employee_assignment import EmployeeAssignment
from app.models.expense import Expense
from app.models.expense_allocation import ExpenseAllocation
from app.models.expense_history import ExpenseHistory
from app.models.user import User

TEST_PASSWORD = "Prueba123!"


@pytest.fixture(scope="session", autouse=True)
def _dispose_engine():
    yield
    engine.dispose()


def _seed_user(role: str) -> User:
    db = SessionLocal()
    try:
        user = db.scalar(select(User).where(User.role == role, User.is_active.is_(True)).limit(1))
    finally:
        db.close()
    assert user is not None, f"No hay usuario {role} activo en la BD (¿falta el seed?)"
    return user


@pytest.fixture(autouse=True)
def _act_as_admin_by_default(request):
    excluded = {
        "test_users.py",
        "test_users_password.py",
        "test_users_registration.py",
        "test_employees_edit.py",
        "test_employees_deactivate.py",
        "test_employees_reactivate.py",
    }
    if request.node.fspath.basename in excluded:
        yield
        return
    user = _seed_user("ADMIN")
    app.dependency_overrides[get_current_user] = lambda: user
    yield
    app.dependency_overrides.pop(get_current_user, None)


SEED_USER_EMAILS = frozenset({
    "admin@pluxee.test",
    "lucia.garcia@pluxee.test",
    "carlos.martin@pluxee.test",
    "javier.lopez@pluxee.test",
    "sara.diaz@pluxee.test",
    "elena.torres@pluxee.test",
    "pedro.sanchez@pluxee.test",
})

TEST_EMAIL_PREFIXES = ("test-", "alta.", "edited.")


def _delete_users_by_ids(db, user_ids: list[int]) -> None:
    if not user_ids:
        return
    expense_ids = db.scalars(
        select(Expense.id).where(
            or_(Expense.user_id.in_(user_ids), Expense.reviewed_by_id.in_(user_ids))
        )
    ).all()
    if expense_ids:
        db.execute(
            ExpenseHistory.__table__.delete().where(ExpenseHistory.expense_id.in_(expense_ids))
        )
        db.execute(
            ExpenseAllocation.__table__.delete().where(
                ExpenseAllocation.expense_id.in_(expense_ids)
            )
        )
        db.execute(Attachment.__table__.delete().where(Attachment.expense_id.in_(expense_ids)))
        db.execute(Expense.__table__.delete().where(Expense.id.in_(expense_ids)))
    db.execute(ExpenseHistory.__table__.delete().where(ExpenseHistory.actor_id.in_(user_ids)))
    db.execute(AuditLog.__table__.delete().where(AuditLog.actor_id.in_(user_ids)))
    db.execute(
        EmployeeAssignment.__table__.delete().where(EmployeeAssignment.user_id.in_(user_ids))
    )
    db.execute(User.__table__.delete().where(User.id.in_(user_ids)))
    db.commit()


@pytest.fixture(autouse=True)
def _cleanup_test_users_and_assignments():
    yield
    with SessionLocal() as db:
        test_prefixes = [User.email.startswith(prefix) for prefix in TEST_EMAIL_PREFIXES]
        user_ids = db.execute(
            select(User.id).where(User.email.not_in(SEED_USER_EMAILS), or_(*test_prefixes))
        ).scalars().all()
        _delete_users_by_ids(db, list(user_ids))


@pytest.fixture()
def real_auth():
    saved = dict(app.dependency_overrides)
    app.dependency_overrides.clear()
    yield
    app.dependency_overrides.clear()
    app.dependency_overrides.update(saved)


@pytest.fixture()
def client() -> TestClient:
    return TestClient(app)


@pytest.fixture()
def admin_headers():
    user = _seed_user("ADMIN")
    return {"Authorization": f"Bearer {create_access_token(user.id, user.role)}"}


@pytest.fixture()
def employee_headers():
    user = _seed_user("EMPLOYEE")
    return {"Authorization": f"Bearer {create_access_token(user.id, user.role)}"}


@pytest.fixture()
def auth_headers() -> Callable[[User], dict[str, str]]:
    def _headers(user: User) -> dict[str, str]:
        token = create_access_token(user.id, user.role)
        return {"Authorization": f"Bearer {token}"}

    return _headers


@pytest.fixture()
def user_factory() -> Callable[..., User]:
    def _create(
        email: str,
        *,
        full_name: str = "Test User",
        role: str = "EMPLOYEE",
        department_id: int | None = 1,
        is_active: bool = True,
        must_change_password: bool = False,
    ) -> User:
        with SessionLocal() as db:
            user = User(
                full_name=full_name,
                email=email,
                password_hash=hash_password(TEST_PASSWORD),
                role=role,
                department_id=department_id,
                must_change_password=must_change_password,
                is_active=is_active,
            )
            db.add(user)
            db.commit()
            db.refresh(user)
            return user

    return _create


@pytest.fixture()
def delete_users() -> Callable[..., None]:
    def _delete(*emails: str) -> None:
        if not emails:
            return
        with SessionLocal() as db:
            user_ids = db.scalars(select(User.id).where(User.email.in_(emails))).all()
            _delete_users_by_ids(db, list(user_ids))

    return _delete
