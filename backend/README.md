# Pluxee Backend

API REST con **Python + FastAPI** y **PostgreSQL** (SQLAlchemy 2.0).

## Estructura

```
backend/
├── app/
│   ├── main.py                ← instancia FastAPI (middlewares + rutas + handlers)
│   ├── server.py              ← arranque del servidor (uvicorn)
│   ├── core/                  ← infraestructura transversal
│   │   ├── config.py          ← variables de entorno (pydantic-settings + .env)
│   │   ├── database.py        ← engine + sesión PostgreSQL (SQLAlchemy 2.0)
│   │   └── errors.py          ← AppError (errores con código HTTP)
│   ├── routes/                ← definición de endpoints (/api/...)
│   ├── schemas/               ← validación de entrada/salida (Pydantic)
│   ├── services/              ← lógica de negocio
│   └── models/                ← 14 modelos SQLAlchemy (una tabla por archivo)
│       ├── __init__.py                 ← importa los 14 (requisito del autogenerate)
│       ├── department.py               ├── global_budget.py
│       ├── user.py                     ├── benefit.py
│       ├── package.py                  ├── package_benefit.py
│       ├── department_budget.py        ├── benefit_budget_reference.py
│       ├── employee_assignment.py      ├── expense.py
│       ├── expense_allocation.py       ├── expense_history.py
│       ├── audit_log.py                └── attachment.py
├── alembic/                   ← migraciones (Alembic)
│   ├── env.py                     ← conecta Alembic con .env y Base.metadata
│   └── versions/                  ← archivos de migración generados
├── alembic.ini                ← configuración de Alembic
├── seed.sql                   ← datos de prueba (ver «Datos de prueba»)
├── scripts/
│   └── seed.py                    ← runner del seed (npm run seed [--reset])
├── tests/                     ← tests con pytest
├── .env.example               ← plantilla de variables de entorno
├── pytest.ini                 ← configuración de pytest
└── requirements.txt           ← dependencias (pip)
```

## Flujo de una petición

```
routes → schema (Pydantic) → service → model (SQL) → PostgreSQL
   │            │               │            │
   │            │               │            └─ queries SQL con SQLAlchemy
   │            │               └─ lógica de negocio
   │            └─ validación/serialización de la respuesta
   └─ endpoint (FastAPI) + inyección de sesión con get_db
```

Errores centralizados: los services lanzan `AppError` (ver `app/core/errors.py`) y
`app/main.py` los convierte en respuesta JSON con su código HTTP.

## Puesta en marcha

```bash
cd backend
python -m venv .venv
.venv\Scripts\pip install -r requirements.txt   # Linux/macOS: .venv/bin/pip install -r requirements.txt
copy .env.example .env                          # Linux/macOS: cp .env.example .env
# Edita .env: JWT_SECRET (mínimo 32 caracteres) y tus datos de PostgreSQL
.venv\Scripts\python -m uvicorn app.main:app --reload   # → http://localhost:4000 (docs: /docs)
```

## Tests

Los tests corren contra la rama `tests` de Neon, una BD aislada de la
compartida (desde la raíz del repo):

```bash
neon env pull --project-id fancy-glitter-51900277 --branch tests --file backend/.env.test   # solo la primera vez
npm run seed:test    # restaura los datos de la rama de tests
npm run test:api     # pytest
```

Si `backend/.env.test` no existe o apunta a la misma BD que `backend/.env`,
pytest se niega a arrancar.

## Migraciones (Alembic)

El esquema de la BD se gestiona con **Alembic**. La URL y los modelos se
cargan desde `app/core/config.py` y `app/core/database.py` (ver `alembic/env.py`);
**no** editar `sqlalchemy.url` en `alembic.ini`.

```bash
cd backend

# 1. Editas/agregas modelos en app/models/ (heredan de Base)
# 2. Generar la revisión (compara contra la BD actual):
.venv\Scripts\python -m alembic revision --autogenerate -m "descripcion del cambio"

# 3. Revisar el archivo generado en alembic/versions/ y aplicar:
.venv\Scripts\python -m alembic upgrade head

# Comandos útiles
.venv\Scripts\python -m alembic current     # versión aplicada a la BD
.venv\Scripts\python -m alembic history     # todas las revisiones
.venv\Scripts\python -m alembic downgrade base   # retroceder todo (¡cuidado!)
```

> El autogenerate solo detecta cambios en modelos importados desde
> `app.core.database.Base` — si agregas un modelo nuevo, impórtalo en
> `app/models/__init__.py` para que lo incluya.

## Tablas (esquema)

14 tablas (el DDL completo está en `alembic/versions/`: baseline
`4957b7117a5c` + `5f2c8a91e4d7` + `b4a7f2c9d1e5`):

| Categoría | Tablas |
|-------|--------|
| Estructura | `departments`, `users` |
| Catálogos | `benefits`, `packages`, `package_benefits` |
| Presupuestos | `global_budgets`, `department_budgets`, `benefit_budget_references` |
| Asignaciones | `employee_assignments` |
| Transaccional | `expenses`, `expense_allocations`, `attachments` |
| Auditoría | `expense_history`, `audit_logs` |

Relación paquete ↔ departamento: **N paquetes por departamento, un
departamento por paquete** — `packages.department_id NOT NULL`. Si dos
departamentos necesitan la misma asignación, se crean dos paquetes distintos. El
presupuesto con el que se cruzan se deriva:
`departments → department_budgets(department_id) → global_budgets(period)`.

Los constraints (CHECK, FK, UNIQUE) están declarados **con sus nombres
exactos** en los modelos (`app/models/`) y en las migraciones — `alembic
revision --autogenerate` contra una BD al día debe quedar **vacío**.

## Endpoints

| Método | Ruta | Auth | Descripción |
|--------|------|------|-------------|
| GET | `/api/health` | — | Estado del servidor y de PostgreSQL |
| GET | `/api/benefits` | Usuario | Lista los beneficios (con filtros) |
| GET | `/api/benefits/{id}` | Usuario | Obtiene un beneficio |
| POST | `/api/benefits` | Admin | Crea un beneficio (409 si nombre duplicado) |
| PUT | `/api/benefits/{id}` | Admin | Actualiza un beneficio (409 si nombre duplicado) |
| PATCH | `/api/benefits/{id}` | Admin | Activa/desactiva un beneficio (baja lógica) |
| GET | `/api/budgets` | Admin | Resumen de presupuestos de un mes (`?period=YYYY-MM-01`) |
| PUT | `/api/budgets/global` | Admin | Crea/actualiza el presupuesto mensual global (409 si reduce por debajo de lo repartido) |
| PUT | `/api/budgets/departments/{id}` | Admin | Fija/actualiza el presupuesto de un departamento en un mes (409 si excede el techo global) |
| PUT | `/api/budgets/departments/{id}/references` | Admin | Guarda/actualiza referencias orientativas por beneficio (solo informativo) |
| GET | `/api/departments` | Usuario | Lista los departamentos (con filtros) |
| GET | `/api/balance/me` | Usuario | Saldo del mes del empleado, paquete a paquete |
| POST | `/api/expenses` | Usuario | Registra un gasto con justificantes (`multipart/form-data`) |
| GET | `/api/expenses/{id}/attachments/{id}` | Usuario | Descarga un justificante (el empleado solo el suyo; `Content-Disposition` con el nombre original) |
| GET | `/docs` | — | Documentación OpenAPI (Swagger) |

Auth: `—` = sin token · `Usuario` = cualquier usuario logueado · `Admin` = solo rol ADMIN.


### Presupuestos en 2 niveles

- **Presupuesto global mensual** (`global_budgets`): un `period` (día 1 del mes) y un `total_amount`. Cada mes es independiente; el saldo no gastado no se traslada al mes siguiente.
- **Presupuesto por departamento** (`department_budgets`): requiere que exista el global del mes. La suma de todos los departamentos de un mes no puede superar el `total_amount` global (regla de techo). Al reducir el global, no puede bajar de lo ya repartido (regla de suelo).
- **Referencia informativa por beneficio** (`benefit_budget_references`): `indicative_amount` puramente orientativo; no suma al presupuesto del departamento ni bloquea nada.

Las fechas de `period` se normalizan automáticamente al día 1 del mes (ej. `2026-11-15` → `2026-11-01`).

### Registro de gastos

`POST /api/expenses` acepta `multipart/form-data` con `benefit_id`, `amount`,
`expense_date`, `description` y uno o varios `files` (PDF, PNG o JPEG, hasta 1,5 MB
por fichero y 4 MB en total, para no superar el límite de 4.5 MB por petición
de Vercel).

Antes de escribir nada se comprueba que el beneficio esté activo, que el importe sea
mayor que 0, que la fecha caiga dentro del mes en curso y que el saldo disponible del
empleado alcance; si no, devuelve `400` con el motivo.

Los justificantes se guardan en la columna `content` (bytea) de `attachments`,
junto con sus metadatos; no se escribe nada en disco, porque en Vercel el
sistema de archivos de la función es de solo lectura. El gasto se crea en
estado `PENDING` junto con sus imputaciones en `expense_allocations` dentro de
una única transacción: si algo falla, se revierte el conjunto.

### Reparto del gasto entre paquetes

Un mismo beneficio puede estar cubierto por varios paquetes del empleado. El módulo
`app/services/allocation.py` decide cómo imputar el importe y lo hace siguiendo dos
criterios:

- **Prioridad**: primero se agotan los paquetes monobeneficio, que son los más
  restrictivos, y después los multibeneficio, que son los más flexibles. Así el saldo
  flexible sigue disponible para los beneficios que solo admiten un paquete.
- **Cobertura exacta**: cada paquete se consume antes de pasar al siguiente y la suma
  de las imputaciones coincide siempre con el importe del gasto, sin céntimos
  huérfanos.

Si el saldo disponible total no llega al importe, el gasto se rechaza antes de crear
ningún registro. La función es pura —no accede a la base de datos—, lo que permite
probarla de forma aislada en `tests/test_allocation.py`; la persistencia se verifica
en `tests/test_expenses.py`.

## Datos de prueba (seed)

`seed.sql` trae datos inventados (3 departamentos, 7 usuarios, presupuestos de
noviembre de 2026, gastos y justificantes de ejemplo) para desarrollo y demo —
**nunca** para producción. Contraseña de prueba de todos los usuarios:
`Prueba123!`.

```bash
# Desde la raíz del repo — usa la conexión de la app (Neon o local)
npm run seed              # si la BD está vacía
npm run seed -- --reset   # TRUNCATE de las 14 tablas y vuelve a sembrar
npm run seed:test         # TRUNCATE + seed sobre la BD de tests
```

En **pgAdmin** (Postgres local migrada con `alembic upgrade head`): pega
`seed.sql` en el Query Tool y ejecuta con F5. La comprobación final debe dar
a Lucía **Comida = 70,00** y **Transporte = 10,00** (el runner imprime
`SEED RESULT: PASS`).

## Variables de entorno

Todas se definen en `backend/.env` (plantilla: `.env.example`).

| Variable | Descripción | Obligatoria |
|----------|-------------|-------------|
| `APP_ENV` | Entorno (`development` \| `production` \| `test`) | Sí |
| `HOST` | Interfaz de escucha del servidor | Sí |
| `PORT` | Puerto del servidor | Sí |
| `CORS_ORIGINS` | Orígenes CORS permitidos (separados por coma) | Sí |
| `JWT_SECRET` | Secreto de firma de los tokens (mínimo 32 caracteres) | Sí |
| `JWT_ALGORITHM` | Algoritmo de firma (por ejemplo `HS256`) | Sí |
| `JWT_EXPIRES_MINUTES` | Caducidad del token en minutos | Sí |
| `LOGIN_RATE_LIMIT` | Intentos de login permitidos por ventana y por IP | No |
| `LOGIN_RATE_WINDOW` | Duración de la ventana del rate limit, en segundos | No |
| `DATABASE_URL` | URL de Neon para la app (pooled); si falta, se usan las `DB_*` | No |
| `DATABASE_URL_UNPOOLED` | URL de Neon para Alembic (sin pooler); si falta, se usa `DATABASE_URL` | No |
| `DB_HOST` | Host de PostgreSQL (fallback local) | Sí |
| `DB_PORT` | Puerto de PostgreSQL (fallback local) | Sí |
| `DB_USER` | Usuario de PostgreSQL (fallback local) | Sí |
| `DB_PASSWORD` | Contraseña de PostgreSQL (fallback local) | Sí |
| `DB_NAME` | Base de datos (fallback local) | Sí |

> La BD compartida del equipo vive en **Neon**:
> `neon env pull --branch production --file backend/.env` actualiza solo
> `DATABASE_URL` y `DATABASE_URL_UNPOOLED` (ver [README principal](../README.md#base-de-datos-compartida-neon)).
> Si no hay ninguna `DATABASE_URL`, se usa la Postgres local (`DB_*`).

El servidor no arranca si falta una variable obligatoria o si `JWT_SECRET`
tiene menos de 32 caracteres.

Rate limit en `POST /login`: `LOGIN_RATE_LIMIT` intentos por
`LOGIN_RATE_WINDOW` segundos y por IP, con respuesta `429`. Queda desactivado
cuando `APP_ENV=test`, para que la suite no se tropiece con él.
El acceso lo delimitan además `CORS_ORIGINS` y la autenticación JWT.