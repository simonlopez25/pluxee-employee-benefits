from __future__ import annotations

from datetime import date
from decimal import Decimal

import pytest
from sqlalchemy import delete, select

from app.core.database import SessionLocal
from app.models import Attachment, Benefit, Expense, User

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


def _download(client, expense_id: int, attachment_id: int, headers: dict | None = None):
    return client.get(f"/api/expenses/{expense_id}/attachments/{attachment_id}", headers=headers)


def test_admin_downloads_receipt(receipt, client, real_auth, admin_headers) -> None:
    response = _download(client, receipt["expense"], receipt["attachment"], admin_headers)

    assert response.status_code == 200
    assert response.headers["content-type"] == "application/pdf"
    assert response.content == PDF_BYTES

    disposition = response.headers["content-disposition"]
    assert disposition.startswith("inline")
    assert 'filename="ticket.pdf"' in disposition
    assert "filename*=UTF-8''ticket.pdf" in disposition


def test_download_sends_utf8_filename(receipt, client, real_auth, admin_headers) -> None:
    with SessionLocal() as db:
        attachment = Attachment(
            expense_id=receipt["expense"],
            content=PDF_BYTES,
            original_name="facturación.pdf",
            mime_type="application/pdf",
        )
        db.add(attachment)
        db.commit()
        attachment_id = attachment.id

    response = _download(client, receipt["expense"], attachment_id, admin_headers)

    assert response.status_code == 200
    disposition = response.headers["content-disposition"]
    assert 'filename="facturacion.pdf"' in disposition
    assert "filename*=UTF-8''facturaci%C3%B3n.pdf" in disposition


def test_owner_downloads_own_receipt(receipt, client, real_auth, auth_headers) -> None:
    owner = _employee("lucia.garcia@pluxee.test")

    response = _download(client, receipt["expense"], receipt["attachment"], auth_headers(owner))

    assert response.status_code == 200


def test_other_employee_cannot_download_receipt(receipt, client, real_auth, auth_headers) -> None:
    other = _employee("carlos.martin@pluxee.test")

    response = _download(client, receipt["expense"], receipt["attachment"], auth_headers(other))

    assert response.status_code == 403


def test_receipt_of_another_expense_returns_404(receipt, client) -> None:
    assert _download(client, 999999999, receipt["attachment"]).status_code == 404
    assert _download(client, receipt["expense"], 999999999).status_code == 404
