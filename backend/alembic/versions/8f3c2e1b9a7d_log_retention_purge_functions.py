from collections.abc import Sequence

from alembic import op

revision: str = "8f3c2e1b9a7d"
down_revision: str | Sequence[str] | None = "e7f3a1c9d2b4"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.execute("""
        CREATE OR REPLACE FUNCTION purge_expense_history()
        RETURNS void
        LANGUAGE plpgsql
        AS $$
        BEGIN
            DELETE FROM expense_history WHERE created_at < now() - interval '7 years';
        END;
        $$;
    """)

    op.execute("""
        CREATE OR REPLACE FUNCTION purge_audit_log()
        RETURNS void
        LANGUAGE plpgsql
        AS $$
        BEGIN
            DELETE FROM audit_logs WHERE created_at < now() - interval '1 year';
        END;
        $$;
    """)


def downgrade() -> None:
    op.execute("DROP FUNCTION IF EXISTS purge_expense_history();")
    op.execute("DROP FUNCTION IF EXISTS purge_audit_log();")
