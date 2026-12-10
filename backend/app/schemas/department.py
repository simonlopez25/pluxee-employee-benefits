from __future__ import annotations

from datetime import datetime
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, StringConstraints

DepartmentName = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)
]


class DepartmentBase(BaseModel):
    name: DepartmentName = Field(description="Nombre del departamento")


class DepartmentCreate(DepartmentBase):
    pass


class DepartmentUpdate(DepartmentBase):
    pass


class DepartmentResponse(DepartmentBase):
    model_config = ConfigDict(
        from_attributes=True,
        json_schema_extra={
            "example": {
                "id": 1,
                "name": "Ventas",
                "currency": "EUR",
                "is_active": True,
                "created_at": "2026-11-20T09:45:49Z",
            }
        },
    )

    id: int = Field(description="Identificador único del departamento")
    currency: str = Field(description="Divisa del departamento (en el MVP siempre EUR)")
    is_active: bool = Field(description="Departamento activo")
    created_at: datetime = Field(description="Fecha de creación")


class DepartmentPackageSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int = Field(description="Identificador único del paquete")
    name: str = Field(description="Nombre del paquete")


class DepartmentListResponse(DepartmentResponse):
    employee_count: int = Field(
        default=0,
        description="Número de empleados activos asignados al departamento",
    )
    packages: list[DepartmentPackageSummary] = Field(
        default_factory=list,
        description="Paquetes activos asociados al departamento",
    )
