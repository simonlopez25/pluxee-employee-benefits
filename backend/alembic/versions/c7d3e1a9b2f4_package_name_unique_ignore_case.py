"""Índice único de nombre de paquete por departamento ignorando mayúsculas."""
from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

# revision identifiers, used by Alembic.
revision: str = 'c7d3e1a9b2f4'
down_revision: str | Sequence[str] | None = 'b4a7f2c9d1e5'
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Cambia el UNIQUE (name, department_id) por uno que ignora mayúsculas."""
    op.drop_constraint('uq_package_name_department', 'packages', type_='unique')
    op.create_index(
        'uq_package_name_department',
        'packages',
        ['department_id', sa.text('lower(name)')],
        unique=True,
    )


def downgrade() -> None:
    """Vuelve al UNIQUE que distingue mayúsculas."""
    op.drop_index('uq_package_name_department', table_name='packages')
    op.create_unique_constraint(
        'uq_package_name_department', 'packages', ['name', 'department_id']
    )