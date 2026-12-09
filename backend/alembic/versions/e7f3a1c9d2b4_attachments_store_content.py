from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "e7f3a1c9d2b4"
down_revision: str | Sequence[str] | None = "c7d3e1a9b2f4"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    # El justificante pasa a vivir en la propia fila: en Vercel el disco de
    # la función es de solo lectura, así que no se puede escribir en uploads/.
    # Las filas antiguas no tenían sus bytes recuperables (los ficheros nunca
    # se sirvieron), así que se quedan con contenido vacío.
    op.add_column("attachments", sa.Column("content", sa.LargeBinary(), nullable=True))
    op.execute("UPDATE attachments SET content = ''::bytea WHERE content IS NULL")
    op.alter_column(
        "attachments",
        "content",
        existing_type=sa.LargeBinary(),
        nullable=False,
    )
    op.drop_column("attachments", "storage_path")


def downgrade() -> None:
    op.add_column("attachments", sa.Column("storage_path", sa.Text(), nullable=True))
    op.execute("UPDATE attachments SET storage_path = '' WHERE storage_path IS NULL")
    op.alter_column(
        "attachments",
        "storage_path",
        existing_type=sa.Text(),
        nullable=False,
    )
    op.drop_column("attachments", "content")
