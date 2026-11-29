from __future__ import annotations

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.core.config import settings
from app.core.errors import AppError, translate_validation_errors
from app.routes import api_router


def create_app() -> FastAPI:
    app = FastAPI(
        title="Pluxee Employee Benefits API",
        version="0.1.0",
        docs_url="/docs",
        description="API del catálogo de beneficios para empleados (HU-09).",
        openapi_tags=[
            {
                "name": "balance",
                "description": "Saldo disponible del empleado.",
            },
            {
                "name": "benefits",
                "description": "Catálogo de beneficios.",
            },
            {
                "name": "budgets",
                "description": "Presupuestos en 2 niveles y referencias informativas por beneficio.",
            },
            {
                "name": "departments",
                "description": "Departamentos de la plantilla.",
            },
            {
                "name": "health",
                "description": "Estado del servidor.",
            },
            {
                "name": "packages",
                "description": "Paquetes de beneficios (mono y multibeneficio).",
            },
        ],
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH"],
        allow_headers=["Accept", "Authorization", "Content-Type"],
    )

    app.include_router(api_router)
    
    @app.exception_handler(AppError)
    async def app_error_handler(request: Request, exc: AppError) -> JSONResponse:
        return JSONResponse(
            status_code=exc.status_code,
            content={"error": {"code": exc.code, "message": exc.message}},
        )

    @app.exception_handler(RequestValidationError)
    async def validation_error_handler(
        request: Request, exc: RequestValidationError
    ) -> JSONResponse:
        return JSONResponse(
            status_code=422,
            content={"detail": translate_validation_errors(list(exc.errors()))},
        )

    return app


app = create_app()