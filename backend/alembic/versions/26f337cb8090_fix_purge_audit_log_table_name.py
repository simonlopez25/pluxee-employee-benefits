from collections.abc import Sequence

from alembic import op

revision: str = "26f337cb8090"
down_revision: str | Sequence[str] | None = "7eb95d857755"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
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
