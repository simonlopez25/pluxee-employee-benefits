from __future__ import annotations

import logging

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.core.config import settings
from app.core.errors import AppError, translate_validation_errors
from app.routes import api_router

logger = logging.getLogger(__name__)


def create_app() -> FastAPI:
    app = FastAPI(
        title="Pluxee Employee Benefits API",
        version=settings.app_version,
        docs_url="/docs" if settings.docs_enabled else None,
        openapi_tags=[
            {
                "name": "assignments",
                "description": "Asignación de paquetes a los empleados de un departamento.",
            },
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
                "description": (
                    "Presupuestos en 2 niveles y referencias informativas por beneficio."
                ),
            },
            {
                "name": "dashboard",
                "description": "Resumen del dashboard de administración y exportación de gastos.",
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
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=settings.cors_methods,
        allow_headers=settings.cors_headers,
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

    @app.exception_handler(Exception)
    async def unhandled_error_handler(request: Request, exc: Exception) -> JSONResponse:
        logger.exception("Unhandled error on %s %s", request.method, request.url.path)
        return JSONResponse(
            status_code=500,
            content={
                "error": {
                    "code": "internal_error",
                    "message": "Error interno del servidor",
                }
            },
        )

    return app


app = create_app()
