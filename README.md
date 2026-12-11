<!-- Banner Principal -->
  <img src="https://github.com/user-attachments/assets/fcad27ef-6ff8-46df-88c8-d176b007d153" alt="Banner Pluxee Beneficios" width="100%" />
<div align="center">
 

  <br/>

  <img src="https://readme-typing-svg.herokuapp.com?font=Fira+Code&weight=600&size=21&pause=1000&color=1CE86B¢er=true&vCenter=true&width=850&lines=Digitalizando+la+experiencia+de+beneficios+corporativos;Comida+%7C+Transporte+%7C+Guarderia+%7C+Bienestar+integral;Gestion+agil%2C+flexible+y+100%25+pensada+para+las+personas;Impulsando+el+compromiso+y+el+valor+de+cada+equipo" alt="Typing SVG" />
</div>



<div align="center">

# Pluxee Employee Benefits

**Plataforma web para la gestión de beneficios flexibles de empleados**

[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![Python](https://img.shields.io/badge/Python-3.11+-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-4169E1?logo=postgresql&logoColor=white)](https://neon.tech/)
[![SQLAlchemy](https://img.shields.io/badge/SQLAlchemy-2.0-D71F00)](https://www.sqlalchemy.org/)
[![License](https://img.shields.io/badge/Uso-Acad%C3%A9mico-221C46)](#licencia)

[Demo](https://pluxee-employee-benefits.vercel.app/)  · [Documentación funcional](https://drive.google.com/drive/folders/1j-LJCNMYqM8HasjxIs99iAYEBMSz0fCA?usp=drive_link) · 

</div>

---

## Sobre el proyecto

**Pluxee Employee Benefits** es una aplicación web para gestionar beneficios flexibles de empleados en una sola plataforma. Permite a RR. HH. administrar catálogo, presupuestos y asignaciones, y permite a cada empleado consultar su saldo y registrar gastos con justificante de forma trazable.

El portal tiene dos espacios:

- **Panel de administración (ADMIN / RR. HH.)**. Gestión de grupos, empleados, beneficios, paquetes, presupuestos, asignaciones, revisión de gastos, auditoría y dashboard.
- **Portal de empleado (EMPLOYEE)**. Consulta de saldo y paquetes, registro de gastos con justificante e historial personal de solicitudes.

Es el proyecto final desarrollado por el **Equipo 3 · Factoría F5** en colaboración con **Pluxee**, a partir del briefing del cliente y las decisiones acordadas durante las reuniones y sprints.

---

## Índice

- [Capturas](#capturas)
- [Funcionalidades](#funcionalidades)
- [Ciclo de vida de un gasto](#ciclo-de-vida-de-un-gasto)
- [Permisos por rol](#permisos-por-rol)
- [Tecnologías](#tecnologías)
- [Arquitectura](#arquitectura)
- [Modelo de datos](#modelo-de-datos)
- [Puesta en marcha](#puesta-en-marcha)
- [Variables de entorno](#variables-de-entorno)
- [Comandos](#comandos)
- [Tests](#tests)
- [API](#api)
- [Seguridad y reglas de negocio](#seguridad-y-reglas-de-negocio)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Estado del proyecto](#estado-del-proyecto)
- [Equipo](#equipo)
- [Licencia](#licencia)
---
  
## Capturas

<div align="center">

<img width="1716" height="870" alt="Collage_Pluxee_Benefits" src="https://github.com/user-attachments/assets/4d0e17e4-5733-4c17-8aaf-a34a6ae068db" />

Figma (prototipo inicial que fue adaptado posteriormente con las sugerencias del cliente)

<img width="740" height="178" alt="figma pluxee" src="https://github.com/user-attachments/assets/e4ffa948-83ec-49d6-877a-4818140e1862" />


</div>

---

## Funcionalidades

Cada rol accede únicamente a las acciones que le corresponden. Los permisos se validan en backend y también se reflejan en la navegación del frontend.

### Acceso y cuenta

- **Inicio de sesión único** para ADMIN y EMPLOYEE.
- **Redirección por rol** tras autenticación.
- **Cambio de contraseña** (incluido primer acceso con contraseña temporal).
- **Cuentas desactivadas** sin acceso al sistema.

### Administrador · RR. HH. (`ADMIN`)

- **Dashboard** con métricas clave: empleados con paquete, presupuesto global, saldo asignado, consumido, pendientes y consumo por beneficio.
- **Exportación CSV** de gastos (compatible con Excel), con filtros.
- **Grupos/departamentos**: alta, edición y consulta.
- **Empleados**: alta, edición, baja lógica y reactivación.
- **Catálogo de beneficios**: crear, editar y activar/desactivar beneficios (`is_basic`, `is_active`).
- **Paquetes**: crear paquetes mono/multibeneficio con importe por defecto y beneficios asociados.
- **Presupuestos**: presupuesto global mensual, presupuesto por departamento y referencias informativas por beneficio.
- **Asignaciones**: asignar paquetes y ajustar importes individuales por empleado.
- **Revisión de gastos**: aprobar o denegar gastos pendientes, con motivo obligatorio en el rechazo.
- **Auditoría**: consulta de trazabilidad de acciones y cambios de estado.

### Empleado (`EMPLOYEE`)

- **Inicio personal** con resumen de saldo disponible, asignado y consumido.
- **Mis beneficios/paquetes**: detalle de asignaciones y saldo por beneficio.
- **Registro de gasto**: selecciona beneficio, importe, fecha y justificante; el sistema valida saldo y reparte automáticamente.
- **Historial de gastos**: consulta de gastos propios con filtros por estado y fechas, y visualización del motivo de rechazo.

---

## Ciclo de vida de un gasto
<img width="3712" height="1119" alt="c vida gasto" src="https://github.com/user-attachments/assets/457c85a5-fe44-4e94-9b21-b2b18a121c8d" />







**Reglas clave del flujo:**
- El empleado selecciona **beneficio**, no paquete.
- Al registrar, el sistema valida saldo y crea las imputaciones automáticamente.
- Un gasto `PENDING` descuenta saldo disponible (reserva).
- Un gasto `APPROVED` consolida el consumo.
- Un gasto `REJECTED` libera el saldo retenido.

---

## Permisos por rol

| Acción | EMPLOYEE | ADMIN |
|---|:---:|:---:|
| Iniciar sesión | ✓ | ✓ |
| Ver su propio saldo y paquetes | ✓ |  |
| Registrar gastos propios | ✓ |  |
| Ver historial propio de gastos | ✓ |  |
| Ver dashboard administrativo |  | ✓ |
| Gestionar departamentos y empleados |  | ✓ |
| Gestionar beneficios y paquetes |  | ✓ |
| Gestionar presupuestos y asignaciones |  | ✓ |
| Revisar/aprobar/denegar gastos |  | ✓ |
| Exportar gastos a CSV |  | ✓ |
| Consultar auditoría |  | ✓ |

> Los permisos se comprueban en el backend en cada petición. El frontend además oculta rutas y opciones no permitidas.

---

## Tecnologías

| Capa | Tecnología |
|---|---|
| Frontend | React 19, Vite 7, React Router, Axios, CSS |
| Backend | Python 3.11+, FastAPI, Uvicorn, Pydantic v2 |
| Base de datos | PostgreSQL (Neon), SQLAlchemy 2, Alembic |
| Autenticación | JWT (`python-jose`) + hash de contraseñas (`passlib`/bcrypt) |
| Tests | Pytest, pytest-cov, Vitest, React Testing Library |
| Calidad | Ruff, ESLint, Prettier, pre-commit |
| Despliegue | Vercel (frontend) + API Python / Neon (base de datos) |

---

## Arquitectura


<img width="2694" height="1504" alt="a frontend" src="https://github.com/user-attachments/assets/a9610b56-3a95-4c72-8f73-cbfd0933f39e" />
<img width="2679" height="1504" alt="a backend" src="https://github.com/user-attachments/assets/f348914a-7b5e-43d9-ba2d-1958b86ca5da" />


**Capas backend (por responsabilidad):**
- `routes/`: define endpoints HTTP y validación de entrada/salida.
- `services/`: aplica reglas de negocio y casos de uso.
- `models/`: define tablas y relaciones ORM.
- `schemas/`: define contratos Pydantic de request/response.
- `core/`: configuración, seguridad, base de datos y errores comunes.

**Frontend:**
- Componentes con enfoque **Atomic Design** (atoms/molecules/organisms).
- Páginas por funcionalidad y hooks para lógica de carga/estado.
- Guards de rutas por autenticación y rol.

---

## Modelo de datos

El proyecto usa **PostgreSQL** con **14 tablas** reales (definidas en `backend/app/models/`).
<img width="2720" height="1530" alt="m datos" src="https://github.com/user-attachments/assets/c3e551eb-912a-4189-96f7-e6354dde703d" />


### Tablas y campos

| Tabla | Para qué sirve | Campos principales |
|---|---|---|
| `users` | Usuarios del sistema. Puede ser administrador o empleado. | `id` PK, `department_id` FK → `departments.id` (NULL si ADMIN), `full_name`, `email` (único), `password_hash`, `role` (`ADMIN`/`EMPLOYEE`), `must_change_password`, `is_active`, `deactivated_at`, `created_at` |
| `departments` | Grupos/departamentos de la empresa. | `id` PK, `name` (único), `currency` (por defecto `EUR`), `is_active`, `created_at` |
| `benefits` | Catálogo de beneficios disponibles. | `id` PK, `name` (único), `description`, `is_basic`, `is_active` |
| `packages` | Paquetes de beneficios. | `id` PK, `name` (único), `description`, `default_amount` (>= 0), `is_active` |
| `package_benefits` | Relación N:M entre paquetes y beneficios. | `package_id` PK/FK → `packages.id`, `benefit_id` PK/FK → `benefits.id` |
| `global_budgets` | Presupuesto global mensual (día 1 del mes). | `id` PK, `period` (único, día 1), `amount` (>= 0), `created_at` |
| `department_budgets` | Presupuesto asignado a un departamento dentro de un presupuesto global. | `id` PK, `global_budget_id` FK → `global_budgets.id`, `department_id` FK → `departments.id`, `amount` (>= 0). Único por (`global_budget_id`, `department_id`) |
| `department_assignments` | Asignación de un paquete a un departamento para un presupuesto mensual. | `id` PK, `department_budget_id` FK → `department_budgets.id`, `package_id` FK → `packages.id`, `amount_per_employee` (>= 0), `assigned_at`, `is_active`. Único por (`department_budget_id`, `package_id`) |
| `employee_assignments` | Asignación concreta de un paquete a un empleado. | `id` PK, `department_assignment_id` FK → `department_assignments.id`, `package_id` FK → `packages.id`, `user_id` FK → `users.id`, `assigned_amount` (>= 0), `is_active`. Único por (`department_assignment_id`, `user_id`) |
| `expenses` | Gasto registrado por un empleado. | `id` PK, `user_id` FK → `users.id`, `benefit_id` FK → `benefits.id`, `amount` (> 0), `expense_date`, `description`, `status` (`PENDING`/`APPROVED`/`REJECTED`), `rejection_reason`, `reviewed_by_id` FK → `users.id`, `reviewed_at`, `created_at` |
| `expense_allocations` | Reparto automático del gasto entre asignaciones de paquetes. | `id` PK, `expense_id` FK → `expenses.id`, `employee_assignment_id` FK → `employee_assignments.id`, `package_id` FK → `packages.id`, `benefit_id` FK → `benefits.id`, `amount` (> 0) |
| `attachments` | Justificante adjunto al gasto. | `id` PK, `expense_id` FK → `expenses.id`, `storage_path`, `original_name`, `mime_type`, `uploaded_at` |
| `expense_history` | Historial de cambios de estado del gasto. | `id` PK, `expense_id` FK → `expenses.id`, `actor_id` FK → `users.id`, `previous_status`, `new_status`, `reason`, `created_at` |
| `audit_logs` | Registro de auditoría de acciones administrativas. | `id` PK, `actor_id` FK → `users.id`, `entity_type`, `entity_id`, `action`, `detail` (JSONB), `created_at` |

### Relaciones y reglas importantes del modelo

- **Usuario y departamento:** un `ADMIN` no tiene departamento (`department_id = NULL`); un `EMPLOYEE` sí debe tenerlo.
- **Paquetes y beneficios:** relación N:M mediante `package_benefits`.
- **Presupuesto en dos niveles:** `global_budgets` (mensual) → `department_budgets` (por departamento) → `department_assignments` (paquete asignado al departamento en ese presupuesto).
- **Asignación al empleado:** `employee_assignments` nace de una `department_assignment` y apunta al empleado (`user_id`) y al paquete.
- **Gastos:** `expenses` guarda la solicitud del empleado; `expense_allocations` guarda cómo se reparte ese gasto entre paquetes/asignaciones compatibles.
- **Integridad de reparto:** `expense_allocations` tiene FKs compuestas para asegurar que el paquete pertenece a la asignación del empleado y que el beneficio está cubierto por ese paquete.
- **Trazabilidad:** `expense_history` registra cambios de estado del gasto; `audit_logs` registra acciones administrativas.
- **Borrado protegido:** las relaciones usan `ON DELETE RESTRICT` para evitar perder historial.

---

## Puesta en marcha

### Requisitos

| Herramienta | Versión |
|---|---|
| Python | 3.11 o superior |
| Node.js | 20 o superior |
| npm | 10 o superior |
| PostgreSQL / Neon | Base de datos accesible |
| Git | Versión reciente |

### 1. Clonar el repositorio

```bash
git clone <URL_DEL_REPOSITORIO>
cd pluxee-employee-benefits
```

### 2. Backend

```bash
cd backend
python -m venv .venv
```

Activar entorno virtual:

```bash
# Windows (PowerShell)
.venv\Scripts\Activate.ps1

# Linux / macOS / Git Bash
source .venv/bin/activate
```

Instalar dependencias y configurar entorno:

```bash
pip install -r requirements.txt
cp .env.example .env
```

Configura `backend/.env` (como mínimo `JWT_SECRET` y la conexión a base de datos). Después aplica migraciones, carga datos de prueba y arranca:

```bash
alembic upgrade head
python scripts/seed.py
python -m app.server
```

### 3. Frontend

En otra terminal:

```bash
cd frontend
npm install
npm run dev
```

### 4. URLs locales

| Recurso | URL |
|---|---|
| Frontend | http://localhost:5173 |
| API | http://localhost:4000 |
| Swagger | http://localhost:4000/docs |


---

## Variables de entorno

### Backend (`backend/.env`)

| Variable | Descripción |
|---|---|
| `DATABASE_URL` | URL completa de conexión (alternativa a `DB_*`) |
| `DATABASE_URL_UNPOOLED` | URL sin pooler para migraciones (opcional) |
| `PORT` | Puerto de la API (por defecto `4000`) |
| `APP_ENV` | Entorno (`development` / `production`) |
| `HOST` | Host de escucha (ej. `127.0.0.1`) |
| `CORS_ORIGINS` | Orígenes permitidos, separados por coma |
| `DB_HOST` | Host de base de datos (si no usas `DATABASE_URL`) |
| `DB_PORT` | Puerto de base de datos |
| `DB_USER` | Usuario de base de datos |
| `DB_PASSWORD` | Contraseña de base de datos |
| `DB_NAME` | Nombre de la base de datos |
| `JWT_SECRET` | Clave para firmar JWT (mínimo 32 caracteres) |
| `JWT_ALGORITHM` | Algoritmo JWT (por defecto `HS256`) |
| `JWT_EXPIRES_MINUTES` | Minutos de expiración del token |
| `BCRYPT_ROUNDS` | Coste de bcrypt (mínimo 4) |
| `API_PREFIX` | Prefijo de la API (por defecto `/api`) |
| `APP_VERSION` | Versión de la aplicación |
| `LOG_LEVEL` | Nivel de log (ej. `INFO`) |
| `DOCS_ENABLED` | Habilita Swagger (`true`/`false`) |

### Frontend (`frontend/.env`)

No es necesario para desarrollo local: el frontend usa el proxy de Vite (`/api` → `http://localhost:4000`).

| Variable | Descripción |
|---|---|
| `VITE_API_TARGET` | (Opcional) URL del backend para el proxy de Vite. Por defecto `http://localhost:4000` |

> Los archivos `.env` no deben subirse al repositorio.

---

## Comandos

| Dónde | Comando | Qué hace |
|---|---|---|
| `backend/` | `python -m app.server` | Arranca la API en desarrollo (puerto `4000`) |
| `backend/` | `alembic upgrade head` | Aplica migraciones |
| `backend/` | `python scripts/seed.py` | Carga datos de prueba |
| `backend/` | `pytest` | Ejecuta tests backend |
| `backend/` | `ruff check .` | Lint backend |
| `frontend/` | `npm run dev` | Arranca frontend en desarrollo |
| `frontend/` | `npm run build` | Genera build de producción |
| `frontend/` | `npm run preview` | Previsualiza build |
| `frontend/` | `npm run test` | Ejecuta tests frontend |
| `frontend/` | `npm run lint` | Lint frontend |

---

## Tests

- **Backend:** Pytest + pytest-cov (tests en `backend/tests/`).
- **Frontend:** Vitest + React Testing Library (tests junto a componentes/páginas/hooks).

Antes de abrir un Pull Request se recomienda ejecutar lint y tests de la parte modificada.

---

## API

La API expone documentación interactiva al arrancar el backend:

- Swagger: `http://localhost:4000/docs`


**Áreas principales:**
- `auth`: autenticación y sesión
- `users`: perfil y gestión de usuarios
- `departments`: departamentos/grupos
- `benefits` / `packages`: catálogo y paquetes
- `budgets`: presupuestos globales y departamentales
- `employee-assignments`: asignaciones
- `expenses`: registro, historial y revisión de gastos
- `dashboard`: métricas y exportación CSV
- `audit`: trazabilidad

---

## Seguridad y reglas de negocio

- Autenticación con JWT y contraseñas hasheadas.
- Control de acceso por rol (`ADMIN` / `EMPLOYEE`) en backend.
- Un empleado solo accede a sus propios datos y gastos.
- El administrador no opera como empleado con saldo propio.
- Reglas de presupuesto: el global no puede ser menor que lo ya repartido.
- No se permiten gastos por encima del saldo disponible.
- El gasto se registra por beneficio y el reparto entre paquetes lo calcula el sistema.
- Los rechazos requieren motivo obligatorio.
- Trazabilidad de cambios con historial de gastos y auditoría.

---

## Estructura del proyecto



<img width="1752" height="2336" alt="estructura" src="https://github.com/user-attachments/assets/568a1a8d-86eb-4313-b3bf-e18dcf775f55" />

```

```

## Estado del proyecto

| Módulo | Estado |
|---|---|
| Login, roles y seguridad | Completado |
| Gestión de departamentos y empleados | Completado |
| Catálogo de beneficios y paquetes | Completado |
| Presupuestos y asignaciones | Completado |
| Registro de gastos y reparto automático | Completado |
| Historial de gastos del empleado | Completado |
| Dashboard y exportación CSV | Completado  |
| Revisión de gastos (aprobar/denegar) | Completado |
| Auditoría y trazabilidad | Completado  |



---


<a id="equipo"></a>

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

<a id="licencia"></a>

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
