-- SEED_RESET_BEGIN
-- TRUNCATE audit_logs, expense_history, attachments, expense_allocations,
--          expenses, employee_assignments,
--          department_budgets, benefit_budget_references, package_benefits,
--          packages, benefits, users, global_budgets, departments
-- RESTART IDENTITY;
-- SEED_RESET_END

BEGIN;


INSERT INTO departments (id, name, currency) VALUES
    (1, 'Ventas',     'EUR'),
    (2, 'Ingeniería', 'EUR'),
    (3, 'Marketing',  'EUR');


INSERT INTO users (id, department_id, full_name, email, password_hash, role,
                   must_change_password, is_active, deactivated_at) VALUES
    (1, NULL, 'Ana Ruiz (RRHH)', 'admin@pluxee.test',
     '$2b$12$786Lgq8876eES2vfb4urfeocuAU7rz4/T1hGl9Q.MmKHatxz.Tf8m', 'ADMIN', FALSE, TRUE, NULL),
    (2, 1, 'Lucía García', 'lucia.garcia@pluxee.test',
     '$2b$12$786Lgq8876eES2vfb4urfeocuAU7rz4/T1hGl9Q.MmKHatxz.Tf8m', 'EMPLOYEE', FALSE, TRUE, NULL),
    (3, 1, 'Carlos Martín', 'carlos.martin@pluxee.test',
     '$2b$12$786Lgq8876eES2vfb4urfeocuAU7rz4/T1hGl9Q.MmKHatxz.Tf8m', 'EMPLOYEE', FALSE, TRUE, NULL),
    (4, 2, 'Javier López', 'javier.lopez@pluxee.test',
     '$2b$12$786Lgq8876eES2vfb4urfeocuAU7rz4/T1hGl9Q.MmKHatxz.Tf8m', 'EMPLOYEE', FALSE, TRUE, NULL),
    (5, 2, 'Sara Díaz', 'sara.diaz@pluxee.test',
     '$2b$12$786Lgq8876eES2vfb4urfeocuAU7rz4/T1hGl9Q.MmKHatxz.Tf8m', 'EMPLOYEE', TRUE, TRUE, NULL),
    (6, 3, 'Elena Torres', 'elena.torres@pluxee.test',
     '$2b$12$786Lgq8876eES2vfb4urfeocuAU7rz4/T1hGl9Q.MmKHatxz.Tf8m', 'EMPLOYEE', FALSE, TRUE, NULL),
    (7, 3, 'Pedro Sánchez', 'pedro.sanchez@pluxee.test',
     '$2b$12$786Lgq8876eES2vfb4urfeocuAU7rz4/T1hGl9Q.MmKHatxz.Tf8m', 'EMPLOYEE', FALSE, FALSE, '2026-10-31 18:00:00+01');


INSERT INTO benefits (id, name, description, is_basic) VALUES
    (1, 'Comida',
     'Gastos en restauración. El empleado pide el reembolso con un ticket o factura y el importe gastado. El administrador lo aprueba o lo deniega con sus propios criterios.',
     TRUE),
    (2, 'Transporte',
     'Reembolso o pago previo de billetes de tren, autobús u otro transporte público terrestre.',
     TRUE),
    (3, 'Formación',
     'El empleado solicita que la empresa compre libros o cursos de formación.',
     TRUE),
    (4, 'Guardería',
     'El empleado solicita cada mes la mensualidad de la guardería de su hijo o hijos.',
     TRUE);


INSERT INTO packages (id, name, description, default_amount, department_id) VALUES
    (1, 'Comida y transporte', 'Saldo compartido entre comida y transporte', 100.00, 1),
    (2, 'Comida',              NULL,                                          60.00, 1),
    (3, 'Transporte',          NULL,                                          50.00, 2),
    (4, 'Formación',           NULL,                                         150.00, 2),
    (5, 'Guardería',           NULL,                                         300.00, 3),
    (6, 'Comida y transporte flexible',
         'Saldo compartido entre comida y transporte',                       100.00, 3);

INSERT INTO package_benefits (package_id, benefit_id) VALUES
    (1, 1), (1, 2),
    (2, 1),
    (3, 2),
    (4, 3),
    (5, 4),
    (6, 1), (6, 2);


INSERT INTO global_budgets (id, period, amount) VALUES
    (1, '2026-11-01', 10000.00);

INSERT INTO department_budgets (id, global_budget_id, department_id, amount) VALUES
    (1, 1, 1, 3000.00),
    (2, 1, 2, 3000.00),
    (3, 1, 3, 2000.00);


INSERT INTO employee_assignments (id, package_id, user_id, assigned_amount) VALUES
    (1, 1, 2, 100.00),
    (2, 2, 2,  60.00),
    (3, 1, 3, 100.00),
    (4, 2, 3,  60.00),
    (5, 4, 4, 150.00),
    (6, 3, 4,  50.00),
    (7, 4, 5, 150.00),
    (8, 3, 5,  50.00),
    (9,  6, 6,  80.00),
    (10, 5, 6, 300.00);


INSERT INTO expenses (id, user_id, benefit_id, amount, expense_date, description,
                      status, rejection_reason, reviewed_by_id, reviewed_at, created_at) VALUES
    (1, 2, 2,  90.00, '2026-11-03', 'Abono mensual de tren',
     'APPROVED', NULL, 1, '2026-11-04 10:00:00+01', '2026-11-03 09:15:00+01'),
    (2, 3, 1,  12.50, '2026-11-05', 'Menú del día con cliente',
     'APPROVED', NULL, 1, '2026-11-06 09:30:00+01', '2026-11-05 14:40:00+01'),
    (3, 3, 1,  20.00, '2026-11-07', 'Cena de fin de semana',
     'REJECTED', 'El ticket es de un sábado y no corresponde a una jornada laboral.', 1, '2026-11-08 11:00:00+01', '2026-11-07 22:10:00+01'),
    (4, 4, 3, 120.00, '2026-11-10', 'Curso online de Python avanzado',
     'PENDING', NULL, NULL, NULL, '2026-11-10 12:00:00+01'),
    (5, 6, 4, 300.00, '2026-11-02', 'Mensualidad de guardería de noviembre',
     'APPROVED', NULL, 1, '2026-11-03 16:00:00+01', '2026-11-02 08:30:00+01'),
    (6, 6, 1,  15.00, '2026-11-12', 'Desayuno de trabajo',
     'PENDING', NULL, NULL, NULL, '2026-11-12 10:20:00+01');

INSERT INTO expense_allocations (id, expense_id, employee_assignment_id, package_id, benefit_id, amount) VALUES
    (1, 1, 1,  1, 2,  90.00),
    (2, 2, 4,  2, 1,  12.50),
    (3, 3, 4,  2, 1,  20.00),
    (4, 4, 5,  4, 3, 120.00),
    (5, 5, 10, 5, 4, 300.00),
    (6, 6, 9,  6, 1,  15.00);


INSERT INTO attachments (id, expense_id, content, original_name, mime_type, uploaded_at) VALUES
    (1, 1, '\x255044462d'::bytea,          'abono_tren_noviembre.pdf', 'application/pdf', '2026-11-03 09:15:00+01'),
    (2, 2, '\xffd8ff'::bytea,              'ticket_restaurante.jpg',   'image/jpeg',      '2026-11-05 14:40:00+01'),
    (3, 3, '\xffd8ff'::bytea,              'ticket_cena.jpg',          'image/jpeg',      '2026-11-07 22:10:00+01'),
    (4, 4, '\x255044462d'::bytea,          'proforma_curso_python.pdf','application/pdf', '2026-11-10 12:00:00+01'),
    (5, 5, '\x255044462d'::bytea,          'recibo_guarderia.pdf',     'application/pdf', '2026-11-02 08:30:00+01'),
    (6, 6, '\x89504e470d0a1a0a'::bytea,    'ticket_desayuno.png',      'image/png',       '2026-11-12 10:20:00+01');


INSERT INTO expense_history (id, expense_id, actor_id, previous_status, new_status, reason, created_at) VALUES
    (1, 1, 1, 'PENDING', 'APPROVED', NULL, '2026-11-04 10:00:00+01'),
    (2, 2, 1, 'PENDING', 'APPROVED', NULL, '2026-11-06 09:30:00+01'),
    (3, 3, 1, 'PENDING', 'REJECTED', 'El ticket es de un sábado y no corresponde a una jornada laboral.', '2026-11-08 11:00:00+01'),
    (4, 5, 1, 'PENDING', 'APPROVED', NULL, '2026-11-03 16:00:00+01');


INSERT INTO audit_logs (id, actor_id, entity_type, entity_id, action, detail, created_at) VALUES
    (1, 1, 'global_budgets',       1, 'create',     '{"period": "2026-11-01", "amount": 10000.00}', '2026-11-01 09:00:00+01'),
    (2, 1, 'department_budgets',   1, 'create',     '{"department": "Ventas", "amount": 3000.00}',  '2026-11-01 09:05:00+01'),
    (3, 1, 'employee_assignments', 9, 'update',     '{"assigned_amount": {"before": 100.00, "after": 80.00}}', '2026-11-01 09:30:00+01'),
    (4, 1, 'users',                7, 'deactivate', '{"is_active": {"before": true, "after": false}}', '2026-10-31 18:00:00+01');


SELECT setval(pg_get_serial_sequence('departments',            'id'), (SELECT MAX(id) FROM departments));
SELECT setval(pg_get_serial_sequence('users',                  'id'), (SELECT MAX(id) FROM users));
SELECT setval(pg_get_serial_sequence('benefits',               'id'), (SELECT MAX(id) FROM benefits));
SELECT setval(pg_get_serial_sequence('packages',               'id'), (SELECT MAX(id) FROM packages));
SELECT setval(pg_get_serial_sequence('global_budgets',         'id'), (SELECT MAX(id) FROM global_budgets));
SELECT setval(pg_get_serial_sequence('department_budgets',     'id'), (SELECT MAX(id) FROM department_budgets));
SELECT setval(pg_get_serial_sequence('employee_assignments',   'id'), (SELECT MAX(id) FROM employee_assignments));
SELECT setval(pg_get_serial_sequence('expenses',               'id'), (SELECT MAX(id) FROM expenses));
SELECT setval(pg_get_serial_sequence('expense_allocations',    'id'), (SELECT MAX(id) FROM expense_allocations));
SELECT setval(pg_get_serial_sequence('attachments',            'id'), (SELECT MAX(id) FROM attachments));
SELECT setval(pg_get_serial_sequence('expense_history',        'id'), (SELECT MAX(id) FROM expense_history));
SELECT setval(pg_get_serial_sequence('audit_logs',             'id'), (SELECT MAX(id) FROM audit_logs));


COMMIT;


SELECT u.full_name,
       p.name                                   AS paquete,
       ea.assigned_amount                       AS asignado,
       ea.assigned_amount - COALESCE(SUM(al.amount)
           FILTER (WHERE e.status IN ('APPROVED', 'PENDING')), 0) AS restante
FROM employee_assignments ea
JOIN users u     ON u.id = ea.user_id
JOIN packages p  ON p.id = ea.package_id
LEFT JOIN expense_allocations al ON al.employee_assignment_id = ea.id
LEFT JOIN expenses e             ON e.id = al.expense_id
GROUP BY u.full_name, p.name, ea.id
ORDER BY u.full_name, p.name;


WITH restante_paquete AS (
    SELECT ea.id, ea.user_id, ea.package_id,
           ea.assigned_amount - COALESCE(SUM(al.amount)
               FILTER (WHERE e.status IN ('APPROVED', 'PENDING')), 0) AS restante
    FROM employee_assignments ea
    LEFT JOIN expense_allocations al ON al.employee_assignment_id = ea.id
    LEFT JOIN expenses e             ON e.id = al.expense_id
    WHERE ea.is_active
    GROUP BY ea.id
)
SELECT u.full_name, b.name AS beneficio, SUM(rp.restante) AS saldo
FROM restante_paquete rp
JOIN users u             ON u.id = rp.user_id
JOIN package_benefits pb ON pb.package_id = rp.package_id
JOIN benefits b          ON b.id = pb.benefit_id
WHERE u.email = 'lucia.garcia@pluxee.test'
GROUP BY u.full_name, b.name
ORDER BY b.name;
