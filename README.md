<!-- Banner Principal -->
  <img src="https://github.com/user-attachments/assets/fcad27ef-6ff8-46df-88c8-d176b007d153" alt="Banner Pluxee Beneficios" width="100%" />
<div align="center">
 

  <br/>

  <img src="https://readme-typing-svg.herokuapp.com?font=Fira+Code&weight=600&size=21&pause=1000&color=1CE86B¢er=true&vCenter=true&width=850&lines=Digitalizando+la+experiencia+de+beneficios+corporativos;Comida+%7C+Transporte+%7C+Guarderia+%7C+Bienestar+integral;Gestion+agil%2C+flexible+y+100%25+pensada+para+las+personas;Impulsando+el+compromiso+y+el+valor+de+cada+equipo" alt="Typing SVG" />
</div>


# Pluxee Employee Benefits

Plataforma web para la gestión de beneficios para empleados (comida, transporte, formación y guardería). Permite a RR. HH. administrar catálogo, presupuestos, paquetes y asignaciones, y a las personas empleadas consultar su saldo y registrar gastos con justificante.

> Estado del proyecto: **en progreso (WIP)**.

## Demo

- Aplicación (Vercel): https://pluxee-employee-benefits.vercel.app
- API / Swagger: http://localhost:4000/docs (solo en local; en Vercel la API se sirve bajo `/api`)

## Descripción

El proyecto centraliza en una sola aplicación procesos que suelen gestionarse de forma manual: configuración de beneficios, reparto de presupuesto, asignación de paquetes por empleado y seguimiento de gastos. La aplicación diferencia dos roles:

- **ADMIN (RR. HH.):** gestión de empleados, departamentos, catálogo de beneficios, paquetes, presupuestos y asignaciones.
- **EMPLOYEE:** consulta de saldo/disponible y registro de gastos con justificante.

La documentación funcional (reglas de negocio, historias de usuario, épicas y acuerdos de producto) se mantiene en el espacio de documentación del equipo.

## Tecnologías

**Frontend**
- React 19 + Vite
- JavaScript (ESM)
- React Router
- Vitest + Testing Library + ESLint

**Backend**
- Python + FastAPI
- SQLAlchemy 2.0 + Alembic
- Pydantic / pydantic-settings
- Pytest + Ruff

**Base de datos e infraestructura**
- PostgreSQL (Neon)
- Vercel (configuración de despliegue)
- Git/GitHub (control de versiones y Pull Requests)

## Arquitectura y patrones

El repositorio es un **monorepo** con dos aplicaciones (`frontend/` y `backend/`) que se comunican mediante una API REST (`/api`).

### Backend (API por capas)

Se implementó una **arquitectura modular por capas** para separar responsabilidades y facilitar el mantenimiento:

- **Routes (capa API):** definen endpoints HTTP y validan entrada/salida con esquemas. Resuelven el problema de acoplar HTTP con lógica de negocio.
- **Schemas (DTO/validación):** modelos Pydantic para contratos de entrada y respuesta. Evitan exponer modelos de BD y centralizan validación.
- **Services (capa de negocio):** contienen reglas y casos de uso (presupuestos, saldo, registro de gastos, reparto). Permiten reutilizar lógica sin depender del framework web.
- **Models (capa de datos):** modelos SQLAlchemy y acceso a persistencia. Aíslan la BD del resto de capas.
- **Core (transversal):** configuración, seguridad (JWT), errores y base de datos. Centraliza concerns comunes y evita duplicación.

Patrones/decisiones aplicadas:
- **Inyección de dependencias (FastAPI `Depends`):** para sesión de BD y autenticación/autorización; facilita pruebas y desacopla componentes.
- **Manejo centralizado de errores:** excepciones de dominio se traducen a respuestas HTTP consistentes.
- **Autenticación JWT + control de roles:** protege endpoints y separa permisos de ADMIN/EMPLOYEE.

### Frontend (SPA modular)

Se implementó **Atomic Design** para la UI (atoms, molecules, organisms, templates, pages):

- **Por qué:** mejora la reutilización de componentes y mantiene consistencia visual.
- **Problema que resuelve:** evita duplicar UI y facilita escalar pantallas sin perder coherencia.

Además se usan:
- **Custom hooks:** encapsulan carga de datos y estado de vista (p. ej. saldo, catálogo, historial), separando lógica de renderizado.
- **Módulos de servicio HTTP/API:** centralizan llamadas a la API y el manejo de token/errores.
- **Rutas protegidas / guards:** controlan acceso por autenticación y rol.

## Estructura del proyecto

```text
.
├── frontend/                 # Aplicación React (Vite)
│   ├── src/
│   │   ├── components/       # UI (Atomic Design)
│   │   ├── pages/            # Páginas/rutas
│   │   ├── hooks/            # Hooks de datos/estado
│   │   ├── services/         # Cliente API
│   │   ├── routes/           # Definición de rutas
│   │   ├── context/          # Estado global (auth)
│   │   └── styles/           # Estilos globales
│   └── package.json
├── backend/                  # API FastAPI
│   ├── app/
│   │   ├── routes/           # Endpoints
│   │   ├── schemas/          # Esquemas Pydantic
│   │   ├── services/         # Lógica de negocio
│   │   ├── models/           # Modelos SQLAlchemy
│   │   ├── core/             # Config, seguridad, BD, errores
│   │   └── main.py           # Entrada de la aplicación
│   ├── alembic/              # Migraciones
│   ├── tests/                # Tests backend
│   └── requirements.txt
├── functions/                # Neon Functions (purga de logs)
├── neon.ts                   # Declaración de functions y triggers
├── .pre-commit-config.yaml
├── vercel.json
└── README.md
```

## Requisitos

- Node.js + npm
- Python 3.11+ (recomendado usar el entorno virtual del proyecto)
- Cuenta Neon (la BD compartida vive en la nube; ver [Base de datos compartida](#base-de-datos-compartida-neon))

## Instalación y ejecución

### 1. Clonar el repositorio

```bash
git clone https://github.com/simonlopez25/pluxee-employee-benefits.git
cd pluxee-employee-benefits
```

### 2. Frontend

```bash
npm install --prefix frontend
npm run dev
```

Frontend: `http://localhost:5173`

### 3. Backend

```bash
cd backend
python -m venv .venv
# Windows
.venv\Scripts\pip install -r requirements.txt
copy .env.example .env
# Linux/macOS
# .venv/bin/pip install -r requirements.txt
# cp .env.example .env
```

Genera un secreto JWT y añádelo a `backend/.env`:

```bash
python -c "import secrets; print(secrets.token_hex(32))"
```

Arranca la API (desde la raíz o desde `backend/` según tu flujo):

```bash
npm run dev:api
```

Backend: `http://localhost:4000` (Swagger: `http://localhost:4000/docs`)

El frontend tiene configurado un **proxy** en `vite.config.js`: las llamadas a `/api/*` se redirigen al backend en el puerto `4000`.

## Base de datos compartida (Neon)

La BD es **Postgres en la nube (Neon)**: todos los compañeros trabajan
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

## Variables de entorno

Crear `backend/.env` a partir de `backend/.env.example`.

| Variable | Descripción | Obligatoria |
|---|---|---|
| `APP_ENV` | Entorno (`development` / `test` / `production`) | Sí |
| `HOST` | Host del servidor backend | Sí |
| `PORT` | Puerto del backend | Sí |
| `CORS_ORIGINS` | Orígenes permitidos para CORS | Sí |
| `JWT_SECRET` | Secreto para firmar JWT (mín. 32 caracteres) | Sí |
| `JWT_ALGORITHM` | Algoritmo JWT (p. ej. `HS256`) | Sí |
| `JWT_EXPIRES_MINUTES` | Expiración del token | Sí |
| `DATABASE_URL` | URL PostgreSQL (Neon/producción) | No* |
| `DATABASE_URL_UNPOOLED` | URL directa para migraciones (Neon) | No |
| `DB_HOST` | Host PostgreSQL local (fallback) | No* |
| `DB_PORT` | Puerto PostgreSQL local (fallback) | No* |
| `DB_USER` | Usuario PostgreSQL local (fallback) | No* |
| `DB_PASSWORD` | Contraseña PostgreSQL local (fallback) | No* |
| `DB_NAME` | Nombre BD local (fallback) | No* |

\* Debe existir `DATABASE_URL` o la configuración local completa (`DB_*`).

## Scripts útiles

| Comando | Descripción |
|---|---|
| `npm run dev` | Arranca frontend |
| `npm run dev:api` | Arranca backend |
| `npm run build` | Build frontend |
| `npm run lint` | Lint frontend |
| `npm run test` | Tests frontend |
| `npm run test:api` | Tests backend (pytest contra la BD de tests) |
| `npm run seed` | Carga datos de prueba (según configuración de BD) |
| `npm run seed:test` | Restaura la BD de tests (TRUNCATE + seed) |
| `npm run start:api` | Arranca backend en producción |

Al agregar una dependencia nueva al backend:

```bash
cd backend
.venv\Scripts\pip install <paquete>
.venv\Scripts\pip freeze > requirements.txt
```

Migraciones de base de datos con **Alembic**: ver [backend/README.md](backend/README.md).

## Tests

```bash
# Frontend
npm run test

# Backend
npm run test:api
```

> Los tests backend deben ejecutarse contra una base de datos de pruebas, no contra la base compartida de desarrollo. Cómo obtenerla: [Base de datos de tests](#base-de-datos-de-tests).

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

## Convenciones de idioma

**Los comentarios y los docstrings se escriben en español.** Son la parte del
código que se lee para entenderlo, y todo el equipo escribe en español.

El resto va en inglés: nombres de funciones, variables, rutas y mensajes de
commit (estos últimos los exige el guardián, ver paso 9 de la checklist).

## Contribución

- Crear rama desde `dev` (`feature/...`, `fix/...`, `chore/...`).
- Usar Conventional Commits (en inglés).
- Abrir Pull Request hacia `dev` con descripción, pruebas realizadas y riesgos/notas.
- Ejecutar lint y tests antes de solicitar revisión.

## Documentación

- Documentación técnica/API: `backend/README.md` y Swagger (`/docs`).
- Documentación funcional (historias de usuario, reglas de negocio, épicas, actas): [Carpeta Drive del proyecto](https://drive.google.com/drive/folders/1U720ewW2RpJFNhwRXte3X-EGEtCnCfEi?usp=drive_link)
- Gestión del proyecto (tablero/backlog): <!-- pegar enlace de Jira si lo tenéis -->

## 👩‍💻 Equipo de desarrollo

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
