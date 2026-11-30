from collections.abc import Sequence

from alembic import op

revision: str = '5f2c8a91e4d7'
down_revision: str | Sequence[str] | None = '4957b7117a5c'
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.execute("ALTER TABLE packages ADD COLUMN department_id INT;")

    op.execute("""
        CREATE TEMP TABLE package_split AS
        WITH pairs AS (
            SELECT DISTINCT da.package_id, db.department_id
            FROM department_assignments da
            JOIN department_budgets db ON db.id = da.department_budget_id
        )
        SELECT pairs.package_id                          AS old_id,
               pairs.department_id,
               ROW_NUMBER() OVER (
                   PARTITION BY pairs.package_id
                   ORDER BY pairs.department_id
               ) AS rn
        FROM pairs
    """)

    op.execute("""
        UPDATE packages pkg
        SET department_id = split.department_id
        FROM package_split split
        WHERE split.old_id = pkg.id AND split.rn = 1
    """)
    op.execute("""
        UPDATE packages
        SET department_id = (SELECT MIN(id) FROM departments)
        WHERE department_id IS NULL
    """)

    op.execute("""
        INSERT INTO packages
            (name, description, default_amount, is_active, department_id)
        SELECT pkg.name || ' (' || dep.name || ')',
               pkg.description,
               pkg.default_amount,
               pkg.is_active,
               split.department_id
        FROM package_split split
        JOIN packages    pkg ON pkg.id = split.old_id
        JOIN departments dep ON dep.id = split.department_id
        WHERE split.rn > 1
    """)

    op.execute("""
        CREATE TEMP TABLE package_split_map AS
        SELECT split.old_id, split.department_id, np.id AS new_id
        FROM package_split split
        JOIN packages    pkg ON pkg.id = split.old_id
        JOIN departments dep ON dep.id = split.department_id
        JOIN packages     np ON np.name = pkg.name || ' (' || dep.name || ')'
        WHERE split.rn > 1
    """)

    op.execute("""
        INSERT INTO package_benefits (package_id, benefit_id)
        SELECT map.new_id, pb.benefit_id
        FROM package_split_map map
        JOIN package_benefits pb ON pb.package_id = map.old_id
    """)

    op.execute(
        "ALTER TABLE expense_allocations "
        "DROP CONSTRAINT fk_expense_allocations_assignment_package;"
    )
    op.execute(
        "ALTER TABLE employee_assignments "
        "DROP CONSTRAINT fk_employee_assignments_assignment_package;"
    )
    op.execute(
        "ALTER TABLE employee_assignments "
        "DROP CONSTRAINT fk_employee_assignments_department_assignment;"
    )
    op.execute(
        "ALTER TABLE employee_assignments "
        "DROP CONSTRAINT uq_employee_assignments_assignment_user;"
    )

    op.execute("""
        UPDATE expense_allocations al
        SET package_id = map.new_id
        FROM employee_assignments ea
        JOIN users u
          ON u.id = ea.user_id
        JOIN package_split_map map
          ON map.department_id = u.department_id
        WHERE al.employee_assignment_id = ea.id
          AND ea.package_id = map.old_id
    """)

    op.execute("""
        UPDATE employee_assignments ea
        SET package_id = map.new_id
        FROM users u
        JOIN package_split_map map
          ON map.department_id = u.department_id
        WHERE ea.user_id = u.id
          AND ea.package_id = map.old_id
    """)

    op.execute("ALTER TABLE packages ALTER COLUMN department_id SET NOT NULL;")
    op.execute("""
        ALTER TABLE packages
            ADD CONSTRAINT fk_packages_department
            FOREIGN KEY (department_id) REFERENCES departments (id)
            ON DELETE RESTRICT
    """)

    op.execute(
        "ALTER TABLE employee_assignments DROP COLUMN department_assignment_id;"
    )
    op.execute("""
        ALTER TABLE employee_assignments
            ADD CONSTRAINT uq_employee_assignments_package_user
            UNIQUE (package_id, user_id)
    """)

    op.execute("""
        ALTER TABLE expense_allocations
            ADD CONSTRAINT fk_expense_allocations_assignment_package
            FOREIGN KEY (employee_assignment_id, package_id)
            REFERENCES employee_assignments (id, package_id)
            ON DELETE RESTRICT
    """)

    op.execute("DROP TABLE department_assignments;")
    op.execute("DROP TABLE package_split_map;")
    op.execute("DROP TABLE package_split;")


def downgrade() -> None:
    op.execute("""
        CREATE TABLE department_assignments (
            id                    SERIAL        PRIMARY KEY,
            department_budget_id  INT           NOT NULL,
            package_id            INT           NOT NULL,
            amount_per_employee   NUMERIC(12,2) NOT NULL,
            assigned_at           TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
            is_active             BOOLEAN       NOT NULL DEFAULT TRUE,

            CONSTRAINT fk_department_assignments_budget
                FOREIGN KEY (department_budget_id) REFERENCES department_budgets (id) ON DELETE RESTRICT,
            CONSTRAINT fk_department_assignments_package
                FOREIGN KEY (package_id) REFERENCES packages (id) ON DELETE RESTRICT,
            CONSTRAINT uq_department_assignments_budget_package
                UNIQUE (department_budget_id, package_id),
            CONSTRAINT uq_department_assignments_id_package
                UNIQUE (id, package_id),
            CONSTRAINT ck_department_assignments_amount
                CHECK (amount_per_employee >= 0)
        );
    """)

    op.execute("""
        INSERT INTO department_assignments
            (department_budget_id, package_id, amount_per_employee)
        SELECT DISTINCT ON (pkg.id)
               db.id, pkg.id, pkg.default_amount
        FROM packages pkg
        JOIN department_budgets db ON db.department_id = pkg.department_id
        ORDER BY pkg.id, db.id
    """)

    op.execute(
        "ALTER TABLE employee_assignments "
        "ADD COLUMN department_assignment_id INT;"
    )
    op.execute("""
        UPDATE employee_assignments ea
        SET department_assignment_id = da.id
        FROM packages pkg
        JOIN department_budgets db
          ON db.department_id = pkg.department_id
        JOIN department_assignments da
          ON da.department_budget_id = db.id AND da.package_id = pkg.id
        WHERE ea.package_id = pkg.id
    """)
    op.execute(
        "ALTER TABLE employee_assignments "
        "ALTER COLUMN department_assignment_id SET NOT NULL;"
    )
    op.execute("""
        ALTER TABLE employee_assignments
            ADD CONSTRAINT fk_employee_assignments_department_assignment
            FOREIGN KEY (department_assignment_id)
            REFERENCES department_assignments (id) ON DELETE RESTRICT
    """)
    op.execute("""
        ALTER TABLE employee_assignments
            ADD CONSTRAINT fk_employee_assignments_assignment_package
            FOREIGN KEY (department_assignment_id, package_id)
            REFERENCES department_assignments (id, package_id)
            ON DELETE RESTRICT
    """)
    op.execute("""
        ALTER TABLE employee_assignments
            ADD CONSTRAINT uq_employee_assignments_assignment_user
            UNIQUE (department_assignment_id, user_id)
    """)
    op.execute(
        "ALTER TABLE employee_assignments "
        "DROP CONSTRAINT uq_employee_assignments_package_user;"
    )

    op.execute("ALTER TABLE packages DROP COLUMN department_id;")