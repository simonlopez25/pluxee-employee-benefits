from __future__ import annotations

from datetime import date
from decimal import Decimal

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import delete, select

from app.core.database import SessionLocal
from app.core.security import get_current_user
from app.main import app
from app.models import Attachment, Benefit, Expense, User

client = TestClient(app)

PDF_BYTES = b"%PDF-1.4\n%%EOF\n"
TEST_DESCRIPTION = "Test HU16 justificante"


def _delete_test_data() -> None:
    with SessionLocal() as db:
        expense_ids = select(Expense.id).where(Expense.description == TEST_DESCRIPTION)
        db.execute(delete(Attachment).where(Attachment.expense_id.in_(expense_ids)))
        db.execute(delete(Expense).where(Expense.description == TEST_DESCRIPTION))
        db.commit()


def _employee(email: str) -> User:
    with SessionLocal() as db:
        return db.scalar(select(User).where(User.email == email))


@pytest.fixture
def receipt():
    _delete_test_data()
    with SessionLocal() as db:
        owner = db.scalar(select(User).where(User.email == "lucia.garcia@pluxee.test"))
        benefit = db.scalar(select(Benefit).limit(1))
        expense = Expense(
            user_id=owner.id,
            benefit_id=benefit.id,
            amount=Decimal("10.00"),
            expense_date=date.today(),
            description=TEST_DESCRIPTION,
        )
        db.add(expense)
        db.flush()
        attachment = Attachment(
            expense_id=expense.id,
            content=PDF_BYTES,
            original_name="ticket.pdf",
            mime_type="application/pdf",
        )
        db.add(attachment)
        db.commit()
        ids = {"expense": expense.id, "attachment": attachment.id}
    yield ids
    _delete_test_data()


def _download(expense_id: int, attachment_id: int):
    return client.get(f"/api/expenses/{expense_id}/attachments/{attachment_id}")


def test_admin_downloads_receipt(receipt) -> None:
    response = _download(receipt["expense"], receipt["attachment"])

    assert response.status_code == 200
    assert response.headers["content-type"] == "application/pdf"
    assert response.content == PDF_BYTES


def test_owner_downloads_own_receipt(receipt) -> None:
    owner = _employee("lucia.garcia@pluxee.test")
    app.dependency_overrides[get_current_user] = lambda: owner

    assert _download(receipt["expense"], receipt["attachment"]).status_code == 200


def test_other_employee_cannot_download_receipt(receipt) -> None:
    other = _employee("carlos.martin@pluxee.test")
    app.dependency_overrides[get_current_user] = lambda: other

    assert _download(receipt["expense"], receipt["attachment"]).status_code == 403


def test_receipt_of_another_expense_returns_404(receipt) -> None:
    assert _download(999999999, receipt["attachment"]).status_code == 404
    assert _download(receipt["expense"], 999999999).status_code == 404
