  <img src="https://github.com/user-attachments/assets/fcad27ef-6ff8-46df-88c8-d176b007d153" alt="Banner Pluxee Beneficios" width="100%" />
<div align="center">
 

  <br/>

  <img src="https://readme-typing-svg.herokuapp.com?font=Fira+Code&weight=600&size=21&pause=1000&color=1CE86B¢er=true&vCenter=true&width=850&lines=Digitalizando+la+experiencia+de+beneficios+corporativos;Comida+%7C+Transporte+%7C+Guarderia+%7C+Bienestar+integral;Gestion+agil%2C+flexible+y+100%25+pensada+para+las+personas;Impulsando+el+compromiso+y+el+valor+de+cada+equipo" alt="Typing SVG" />
</div>

# Pluxee Employee Benefits

Monorepo con el frontend y el backend de la aplicación de beneficios para empleados.

## Estructura

```
pluxee-employee-benefits/
├── frontend/          ← React 19 + Vite (JavaScript)
│   └── src/
│       ├── components/    ← Atomic Design (atoms, molecules, organisms, templates)
│       ├── pages/         ← páginas de la app
│       ├── hooks/         ← hooks personalizados
│       ├── services/      ← cliente de la API
│       ├── styles/        ← estilos globales
│       └── assets/        ← imágenes y estáticos
├── backend/           ← Python + FastAPI (API REST)
│   └── app/
│       ├── main.py          ← instancia FastAPI + middlewares + handlers
│       ├── server.py        ← arranque del servidor (uvicorn)
│       ├── core/            ← infraestructura transversal
│       │   ├── config.py        ← variables de entorno (pydantic-settings)
│       │   ├── database.py      ← engine + sesión PostgreSQL (SQLAlchemy 2.0)
│       │   └── errors.py        ← AppError y errores centralizados
│       ├── routes/          ← endpoints (capa API)
│       ├── schemas/         ← validación de entrada/salida (Pydantic)
│       ├── services/        ← lógica de negocio
│       └── models/          ← queries SQL / acceso a datos
│   └── alembic/           ← migraciones de BD (Alembic)
├── functions/         ← Neon Functions (purga de logs)
├── neon.ts            ← declara las functions y sus triggers
├── package.json       ← scripts de conveniencia
└── README.md
```

Flujo de una petición:

```
routes → schema (Pydantic) → service → model (SQL) → PostgreSQL
```

## Requisitos

- Python 3.11+ (probado con 3.14)
- npm (frontend y dependencias de la raíz)
- Cuenta Neon (la BD compartida vive en la nube; ver [Base de datos compartida](#base-de-datos-compartida-neon))

## Puesta en marcha

```bash
# 1. Dependencias (la raíz las necesita neon deploy)
npm install
npm install --prefix frontend

# 2. Backend: entorno virtual + dependencias
cd backend
python -m venv .venv
.venv\Scripts\pip install -r requirements.txt   # Linux/macOS: .venv/bin/pip install -r requirements.txt
copy .env.example .env                          # Linux/macOS: cp .env.example .env
python -c "import secrets; print(secrets.token_hex(32))"   # pega el valor en JWT_SECRET
cd ..

# 3. Arrancar (cada servicio en su terminal)
npm run dev        # frontend → http://localhost:5173
npm run dev:api    # backend  → http://localhost:4000  (docs en /docs)
```

El frontend tiene configurado un **proxy** en `vite.config.js`: las llamadas a `/api/*` se redirigen al backend en el puerto `4000`.

## Base de datos compartida (Neon)

La BD es **Postgres 18 en la nube (Neon)**: todos los compañeros trabajan
contra los mismos datos desde su máquina local. La CLI de Neon escribe las
credenciales en `backend/.env` y solo toca las variables de Neon: el resto de
líneas (`PORT`, `JWT_SECRET`, …) se conservan.

**Proyecto**: `pluxee` (`fancy-glitter-51900277`) · **rama**: `production` ·
**región**: `aws-us-east-2` (Ohio, EE. UU.)

### Puesta en marcha de un compañero

```bash
# 1. CLI de Neon (solo la primera vez; sin npm global usa `npx neon@latest`)
npm i -g neon@latest

# 2. Login en el navegador (sesión propia: nunca compartas la cuenta)
neon login

# 3. Desde la raíz del repo: baja DATABASE_URL a backend/.env
neon env pull --project-id fancy-glitter-51900277 --branch production --file backend/.env

# 4. Arrancar como siempre
npm run dev        # frontend → http://localhost:5173
npm run dev:api    # backend  → http://localhost:4000 (contra Neon)
```

Comprobación: abre `http://localhost:4000/api/health` →
`{"status":"ok","database":"up"}`.

### Seguridad de las claves

- `backend/.env` y `backend/.env.test` están en `.gitignore`: **nunca se suben**
  al repo. No pegues credenciales en código, commits ni chats.
- Cada persona usa su propia sesión (`neon login`). Si prefieres una API key:
  `neon profile create work --api-key <KEY>` — guárdala fuera del repo.
- Para dar de alta a alguien, invítalo desde Neon Console → **Members** en vez
  de enviar la connection string.

### Comportamiento

- Sin `DATABASE_URL` en `backend/.env`, el backend cae a la Postgres local
  (`DB_*` en `backend/.env`) como fallback.
- Las migraciones de **Alembic** usan la conexión directa
  (`DATABASE_URL_UNPOOLED`) automáticamente:
  `cd backend && .venv\Scripts\python -m alembic upgrade head`.

### Limpieza automática de logs (Neon Functions)

Dos funciones en la rama `production` purgan el histórico caducado. Corren en
Neon, así que no dependen de que nadie tenga la máquina encendida.

| Función | Slug | Cron (UTC) | Qué borra |
| --- | --- | --- | --- |
| `purge-expense-history` | `purgeexpensehist` | `0 3 * * *` | `expense_history` con más de **7 años** |
| `purge-audit-log` | `purgeauditlog` | `0 4 * * *` | `audit_logs` con más de **1 año** |

El cron está en UTC: 03:00 y 04:00 UTC son 04:00 y 05:00 en invierno
peninsular.

- El código está en `functions/` y se declara en `neon.ts`, junto a los
  triggers. Ambas cosas se despliegan de una pasada con `npx neon deploy`.
- Son puras e idempotentes: solo borran filas ya fuera de retención, por lo
  que repetirlas no afecta a los datos vigentes.
- Solo aceptan la entrega del trigger. Neon añade el header
  `x-neon-trigger-invocation-id` al disparar el cron y el proxy lo borra de
  cualquier cliente externo, así que un `POST` manual a la URL devuelve
  `401` y no se puede falsificar. Para lanzarlas a mano está el botón
  *Run now* del Console.
- Comprobación: Console → **Functions** → ambas activas y con `next_run_at`;
  el detalle de cada ejecución está en Console → **Logs** (filtro
  `source=function`).

`npx neon deploy` necesita las dependencias de la raíz instaladas
(`npm install`) y tu propia sesión de `neon login`.

Si la función cambia de base de datos, basta con que esa BD tenga las
procedures `purge_expense_history()` y `purge_audit_log()`: las crea la
migración `7eb95d857755` y las corrige `26f337cb8090`.

### Base de datos de tests

Los tests **nunca** tocan la BD compartida: corren contra la rama `tests` de
Neon, una copia aislada de `production`.

```bash
# 1. Credenciales de la rama de tests (solo la primera vez)
neon env pull --project-id fancy-glitter-51900277 --branch tests --file backend/.env.test

# 2. Tests del backend
npm run test:api

# 3. Restaurar los datos de la rama de tests
npm run seed:test
```

Si `backend/.env.test` no existe o apunta a la misma BD que `backend/.env`,
pytest se niega a arrancar.

La BD de tests se reutiliza entre corridas. Si una suite se interrumpe a
mitad (timeout, Ctrl+C), puede quedar basura de test que haga fallar después
un test de recuentos de seed; `npm run seed:test` la deja limpia.

## Datos de prueba (seed)

`backend/seed.sql` contiene datos inventados (3 departamentos, 7 usuarios,
presupuestos de noviembre de 2026, gastos y justificantes de ejemplo) para
desarrollo, pruebas y demo — **nunca** para producción. Contraseña de prueba
de todos los usuarios: `Prueba123!`.

```bash
npm run seed              # si la BD está vacía
npm run seed -- --reset   # borra los datos (TRUNCATE) y vuelve a sembrar
npm run seed:test         # TRUNCATE + seed sobre la BD de tests
```

El runner (`backend/scripts/seed.py`) usa la misma conexión que la app, así
que sirve igual para **Neon** que para la **Postgres local**. Al terminar
comprueba los recuentos de las 14 tablas y el saldo de Lucía: debe dar
**Comida = 70,00** y **Transporte = 10,00** (`SEED RESULT: PASS`).

También se puede ejecutar a mano en **pgAdmin** (F5) sobre una BD local ya
migrada con `alembic upgrade head`: pega el contenido de `backend/seed.sql`.

## Checklist del nuevo colaborador

Copia y pega en orden (los pasos 4 y 8 son los que suelen olvidarse):

```bash
# 1. Clonar
git clone https://github.com/simonlopez25/pluxee-employee-benefits.git
cd pluxee-employee-benefits

# 2. Dependencias (la raíz las necesita neon deploy)
npm install
npm install --prefix frontend

# 3. Backend (Linux/macOS: .venv/bin/pip y "cp" en lugar de "copy")
cd backend
python -m venv .venv
.venv\Scripts\pip install -r requirements.txt
copy .env.example .env
python -c "import secrets; print(secrets.token_hex(32))"   # pega el valor en JWT_SECRET
cd ..

# 4. BD compartida en Neon — pide acceso antes por Neon Console → Members
npm i -g neon@latest
neon login
neon env pull --project-id fancy-glitter-51900277 --branch production --file backend/.env

# 5. Arrancar (cada servicio en su terminal)
npm run dev        # frontend → http://localhost:5173
npm run dev:api    # backend  → http://localhost:4000

# 6. Verificar: abre http://localhost:4000/api/health
#    → {"status":"ok","database":"up"}

# 7. Tests (BD aislada: nunca tocan la compartida)
neon env pull --project-id fancy-glitter-51900277 --branch tests --file backend/.env.test
npm run test:api

# 8. Guardian de commits — ANTES de tu primer commit (no viaja con el repo)
pip install pre-commit
pre-commit install

# 9. Commit y push (el guardian exige inglés: feat(scope): minúsculas, sin punto)
git add <archivos>
git commit -m "feat(scope): describe your change"
git push
```

> **Nunca subas** `backend/.env` ni `backend/.env.test` (ya están en `.gitignore`)
> ni pegues claves en el código, los commits ni los chats.
> **¿Tocas `app/models/`?** Aplica y verifica migraciones desde `backend/`:
> `.venv\Scripts\python -m alembic upgrade head` y después
> `.venv\Scripts\python -m alembic check` (debe quedar sin cambios).

## Scripts disponibles

| Script | Descripción |
|--------|-------------|
| `npm run dev` | Arranca el frontend (Vite) |
| `npm run dev:api` | Arranca el backend (uvicorn con reload) |
| `npm run build` | Build de producción del frontend |
| `npm run lint` | Lint del frontend (ESLint) |
| `npm run start:api` | Arranca el backend en producción |
| `npm run test:api` | Tests del backend (pytest contra la BD de tests) |
| `npm run seed` | Ejecuta `backend/seed.sql` contra la BD configurada |
| `npm run seed:test` | Restaura la BD de tests (TRUNCATE + seed) |

Al agregar una dependencia nueva al backend:

```bash
cd backend
.venv\Scripts\pip install <paquete>
.venv\Scripts\pip freeze > requirements.txt
```

Migraciones de base de datos con **Alembic**: ver [backend/README.md](backend/README.md).

## Convenciones de idioma

**Los nombres de funciones, variables y rutas van en inglés**, igual que los
mensajes de commit (estos últimos los exige el guardián, ver paso 9 de la checklist).

## Metodología UI y Frontend

El frontend sigue **Atomic Design** organizado en carpetas modulares por componente (cada componente agrupa su `.jsx` y su `.css`; las importaciones apuntan al archivo, sin barriles `index.js`).

Ver detalle en [frontend/src/components/README.md](frontend/src/components/README.md).

### Catálogo de Beneficios

La pantalla principal de administración de beneficios incluye:

1. **Barra de navegación lateral (`AdminSidebar`):**
   * Estilo corporativo (Índigo `#221C46` y verde activo `#00EB5E`).
   * Enlaces directos vía `react-router-dom`: `/dashboard`, `/groups`, `/budgets`, `/catalog`, `/assignments`, `/expenses`.
   * Botón para alternar rol ("Ver como empleado") y tarjeta de perfil de usuario.

2. **Catálogo de beneficios (`BenefitsCatalogSection`):**
   * Encabezado con título descriptivo y botón de acción principal `+ Nuevo beneficio`.
   * Filtros rápidos por estado con contadores dinámicos: *Todos*, *Activos*, *Inactivos*, *Básicos*.
   * Cuadrícula responsiva de tarjetas (`BenefitCard`) con badges de estado, atenuación visual para inactivos, acción rápida de activación/desactivación sin borrado físico y botón de edición.
   * Modal de formulario (`BenefitFormModal`) para crear y editar beneficios con validación en cliente y captura de errores del backend (especialmente `409 Conflict` cuando el nombre ya existe).
   * Contenedor inferior preparado para la integración de paquetes.

### Gestión de Presupuestos

La vista de control presupuestario (`/budgets`) permite gestionar techos de gasto y reparto por departamento:

1. **Selector de Período y Resumen Global (`GlobalBudgetSummary`):**
   * Navegación por mes (`YYYY-MM-01`) que carga por defecto en el mes actual.
   * Aviso explicativo sobre la naturaleza no acumulativa del saldo mensual.
   * Cuatro métricas consolidadas: Presupuesto Global, Repartido a departamentos, Sin Repartir (Disponible) y Porcentaje Consolidado Repartido.
   * Modal (`GlobalBudgetModal`) para ajustar el techo global, impidiendo reducciones por debajo de lo ya asignado (`409 Conflict`).

2. **Tabla Comparativa de Departamentos (`DepartmentBudgetsTable`):**
   * Fusión reactiva de todos los departamentos activos con las asignaciones del mes.
   * Columnas: Departamento, Asignado, Disponible, Consumido, Barra de progreso de Uso del asignado (%) y Acciones.
   * Badges de estado (*"Sin asignar"*) para departamentos aún no dotados de presupuesto en el mes seleccionado.
   * Modal (`DepartmentBudgetModal`) para asignar o reajustar presupuesto departamental (limitado por el remanente global) y definir referencias orientativas por beneficio con validación informativa.

### Gestión de Empleados

La vista de administración de plantilla (`/employees`) permite la gestión de usuarios y su ciclo de vida:

1. **Listado de Plantilla (`EmployeesPage`):**
   * Tabla con nombre completo, correo, rol (badge Administrador / Empleado), departamento asignado, estado (Activo / Inactivo) y fecha de baja lógica.
   * Carga paralela de usuarios y departamentos mediante `userService` y `departmentService`.

2. **Edición de Empleados (`EmployeeFormModal`):**
   * Actualización parcial (`PATCH /api/users/{id}`) con validaciones en cliente y backend.
   * Cumplimiento de integridad: los administradores no tienen departamento asociado y los empleados requieren departamento obligatorio.
   * Seguridad: un administrador no puede rebajar su propio rol para evitar el bloqueo del sistema.

3. **Baja Lógica (`DeactivateConfirmModal`):**
   * Desactivación segura (`PATCH /api/users/{id}/deactivate`): marca `is_active = False` y registra la fecha de baja en UTC sin borrar el registro ni perder históricos.
   * Protección contra auto-baja: el administrador actual no puede darse de baja a sí mismo.
   * Revocación de sesión en caliente: si un usuario dado de baja realiza una petición, `http.js` captura el error 403 `account_inactive`, borra el token de sesión y lo redirige a login.

### Gastos de empleados

El empleado registra un gasto contra el saldo de sus paquetes desde **Registrar
gasto** (`/employee/expenses/new`); **Historial de gastos** apunta a la misma zona de
navegación y se irá completando con la consulta del histórico.

1. **Carga**: `useMyBalance` trae el saldo del mes desde `GET /api/balance/me` y la
   pantalla ofrece los beneficios disponibles en un `CustomSelect`, junto al importe,
   la fecha, el comercio y los justificantes.

2. **Validación en cliente**: importe mayor que 0, fecha limitada al mes en curso,
   comercio obligatorio y entre 1 y 3 justificantes en PDF, PNG o JPEG de hasta 1,5 MB.
   Los ficheros se revisan por tipo y tamaño y se pueden descartar antes de enviar.

3. **Envío**: `expenseService.createExpense` monta un `FormData` y lo envía con
   `postForm('/expenses', ...)`. `http.js` no fuerza el `Content-Type` cuando el body
   es un `FormData` —deja que el navegador incluya su boundary— y mantiene la cabecera
   `Authorization`.

4. **Respuesta**: en éxito se confirma que el gasto queda pendiente de revisión por
   RR.HH. y el formulario se resetea; en error se muestra el mensaje que devuelve la
   API.

La imputación del importe entre los paquetes que cubren el beneficio se detalla en la
documentación del backend.

### Revisión de gastos (administración)

La pantalla de revisión (`/expenses`, `ExpensesManagementPage`) permite aprobar o
rechazar los gastos registrados por los empleados:

1. **Pestañas y listado**: `FilterTabs` con las pestañas *Pendientes*, *Aprobados*,
   *Rechazados* y *Todos*, cada una con su contador. `useExpenses` trae una sola vez
   `GET /api/expenses` (los contadores necesitan los cuatro estados) y el filtro por
   estado se aplica en cliente; el endpoint admite `?status=` por si crece la lista.
   Cada fila (`ExpenseRow`) muestra empleado, beneficio, comercio, fecha, importe, badge
   de estado y, si está rechazado, el motivo.

2. **Acciones solo en pendientes**: `Aprobar` llama a
   `PATCH /api/expenses/{id}/approve`; `Rechazar` abre `RejectExpenseModal`, que exige
   motivo (el backend también lo valida), se cierra con *Escape* o clic fuera, coloca el
   foco en el textarea y lo devuelve al cerrar. Tras la acción se muestra mensaje de
   éxito o error y la lista se recarga; mientras dure la recarga (`isRefreshing` en
   `useExpenses`) las acciones quedan deshabilitadas para no repetir la revisión.

3. **Justificante**: `ReceiptViewerModal` carga `GET /api/expenses/{id}` y descarga cada
   adjunto con `GET /api/expenses/{id}/attachments/{id}` (cabecera `Content-Disposition`
   con el nombre original). El administrador puede descargar el de cualquier gasto; el
   empleado solo el propio, y un adjunto que no pertenezca al gasto devuelve `404`.

Los estados y sus badges viven en una única fuente, `utils/expenseStatus.js`, que
comparten esta vista, el historial del empleado y la tabla de historial de revisiones.

### Flujo de comunicación completa

```text
Frontend (localhost:5173) 
  ──(Peticiones fetch /api/benefits, /api/budgets, /api/users)──> Vite Proxy 
  ──(Reenvío puerto 4000)──────────────────────────────────────> FastAPI (app.routes.benefit, budget, users) 
  ──(SQLAlchemy 2.0)───────────────────────────────────────────> PostgreSQL (Neon en aws-us-east-2)
```

------------------
## Equipo de desarrollo

<table align="center">
  <tr>
    <td align="center" width="20%">
      <a href="https://github.com/simonlopez25">
        <img src="https://github.com/simonlopez25.png" width="90" height="90" alt="Simón López" />
      </a>
      <br />
      <sub><b>Simón López</b></sub>
      <br />
      <a href="https://github.com/simonlopez25">GitHub</a>
    </td>
    <td align="center" width="20%">
      <a href="https://github.com/apariciodiazpatricia-cell">
        <img src="https://github.com/apariciodiazpatricia-cell.png" width="90" height="90" alt="Patricia Aparicio" />
      </a>
      <br />
      <sub><b>Patricia Aparicio</b></sub>
      <br />
      <a href="https://github.com/apariciodiazpatricia-cell">GitHub</a>
    </td>
    <td align="center" width="20%">
      <a href="https://github.com/oscarperezGR">
        <img src="https://github.com/oscarperezGR.png" width="90" height="90" alt="Óscar Pérez" />
      </a>
      <br />
      <sub><b>Óscar Pérez</b></sub>
      <br />
      <a href="https://github.com/oscarperezGR">GitHub</a>
    </td>
    <td align="center" width="20%">
      <a href="https://github.com/mry-rt">
        <img src="https://github.com/mry-rt.png" width="90" height="90" alt="Marisa Ruiz Torres" />
      </a>
      <br />
      <sub><b>Marisa Ruiz Torres</b></sub>
      <br />
      <a href="https://github.com/mry-rt">GitHub</a>
    </td>
    <td align="center" width="20%">
      <a href="https://github.com/margaritabellidoroig">
        <img src="https://github.com/margaritabellidoroig.png" width="90" height="90" alt="Margarita Bellido" />
      </a>
      <br />
      <sub><b>Margarita Bellido</b></sub>
      <br />
      <a href="https://github.com/margaritabellidoroig">GitHub</a>
    </td>
  </tr>
</table>

---

<div align="center">
  <sub>
    🎓 <strong>Proyecto Pedagógico:</strong> Aplicación desarrollada únicamente con fines educativos y de formación técnica.<br />
    Todas las marcas comerciales y referencias visuales pertenecen a sus respectivos propietarios y se utilizan sin ánimo de lucro.<br /><br />
    © 2026 • Equipo de Desarrollo Full Stack
  </sub>
</div>

<div align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&color=0:221144,50:1CE86B,100:221144&height=130§ion=footer&animation=twinkling" width="100%" alt="Footer Pluxee" />
</div>
