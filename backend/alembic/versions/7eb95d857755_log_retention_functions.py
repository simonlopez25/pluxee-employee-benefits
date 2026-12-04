from collections.abc import Sequence

from alembic import op

revision: str = "7eb95d857755"
down_revision: str | Sequence[str] | None = "c7d3e1a9b2f4"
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
            DELETE FROM audit_log WHERE created_at < now() - interval '1 year';
        END;
        $$;
    """)


def downgrade() -> None:
    op.execute("DROP FUNCTION IF EXISTS purge_expense_history();")
    op.execute("DROP FUNCTION IF EXISTS purge_audit_log();")
