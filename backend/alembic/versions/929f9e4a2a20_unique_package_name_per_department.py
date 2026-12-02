from collections.abc import Sequence

from alembic import op

revision: str = "929f9e4a2a20"
down_revision: str | Sequence[str] | None = "5f2c8a91e4d7"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.drop_constraint(op.f("packages_name_key"), "packages", type_="unique")
    op.create_unique_constraint("uq_package_name_department", "packages", ["name", "department_id"])


def downgrade() -> None:
    op.drop_constraint("uq_package_name_department", "packages", type_="unique")
    op.create_unique_constraint(
        op.f("packages_name_key"), "packages", ["name"], postgresql_nulls_not_distinct=False
    )
