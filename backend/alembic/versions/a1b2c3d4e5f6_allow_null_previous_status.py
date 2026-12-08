from collections.abc import Sequence

from alembic import op

revision: str = "a1b2c3d4e5f6"
down_revision: str | Sequence[str] | None = "8f3c2e1b9a7d"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.execute("ALTER TABLE expense_history ALTER COLUMN previous_status DROP NOT NULL;")
    op.execute("""
        ALTER TABLE expense_history
        DROP CONSTRAINT ck_expense_history_previous_status,
        ADD CONSTRAINT ck_expense_history_previous_status
        CHECK (previous_status IS NULL OR previous_status IN ('PENDING', 'APPROVED', 'REJECTED'));
    """)


def downgrade() -> None:
    op.execute("""
        ALTER TABLE expense_history
        DROP CONSTRAINT ck_expense_history_previous_status,
        ADD CONSTRAINT ck_expense_history_previous_status
        CHECK (previous_status IN ('PENDING', 'APPROVED', 'REJECTED'));
    """)
    op.execute("ALTER TABLE expense_history ALTER COLUMN previous_status SET NOT NULL;")
