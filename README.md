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
| `npm run test:api` | Tests backend |
| `npm run seed` | Carga datos de prueba (según configuración de BD) |

## Tests

```bash
# Frontend
npm run test

# Backend
npm run test:api
```

> Los tests backend deben ejecutarse contra una base de datos de pruebas, no contra la base compartida de desarrollo.

## Contribución

- Crear rama desde `dev` (`feature/...`, `fix/...`, `chore/...`).
- Usar Conventional Commits (en inglés).
- Abrir Pull Request hacia `dev` con descripción, pruebas realizadas y riesgos/notas.
- Ejecutar lint y tests antes de solicitar revisión.
## Documentación

- Documentación técnica/API: `backend/README.md` y Swagger (`/docs`).
- Documentación funcional (historias de usuario, reglas de negocio, épicas, actas): https://drive.google.com/drive/folders/1j-LJCNMYqM8HasjxIs99iAYEBMSz0fCA?usp=drive_link
- Gestión del proyecto (tablero/backlog): https://marisa-ruiz.atlassian.net/jira/software/projects/PEB/boards/68/backlog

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
