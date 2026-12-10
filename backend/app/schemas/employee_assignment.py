from __future__ import annotations

from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, computed_field


class EmployeeAssignmentRow(BaseModel):
    user_id: int = Field(description="Id del empleado")
    full_name: str = Field(description="Nombre del empleado")
    assignment_id: int | None = Field(description="Id de la asignación (null si no lo tiene)")
    assigned_amount: Decimal | None = Field(
        description="Importe mensual asignado (null si no lo tiene)"
    )
    consumed_amount: Decimal | None = Field(
        default=None,
        description="Importe ya consumido (aprobado + pendiente) en el periodo actual",
    )

    @computed_field
    @property
    def status(self) -> str:
        return "ASSIGNED" if self.assignment_id is not None else "UNASSIGNED"


class AssignPackageResult(BaseModel):
    package_id: int = Field(description="Id del paquete asignado")
    assigned_count: int = Field(description="Empleados que lo reciben ahora")
    already_assigned_count: int = Field(description="Empleados que ya lo tenían")


class EmployeeAssignmentUpdate(BaseModel):
    assigned_amount: Decimal = Field(
        ge=0,
        max_digits=12,
        decimal_places=2,
        description="Nuevo importe mensual del empleado",
    )


class EmployeeAssignmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int = Field(description="Id de la asignación")
    package_id: int = Field(description="Id del paquete")
    user_id: int = Field(description="Id del empleado")
    assigned_amount: Decimal = Field(description="Importe mensual asignado")
    is_active: bool = Field(description="Asignación activa")
