from __future__ import annotations

from datetime import date

from pydantic import BaseModel, Field

from app.schemas.budget_common import Money


class DashboardEmployees(BaseModel):
    with_package: int = Field(
        description="Empleados activos con al menos una asignación activa de un paquete activo"
    )
    total: int = Field(description="Empleados activos")


class DashboardBudget(BaseModel):
    global_amount: Money = Field(description="Presupuesto global del mes (0 si no está definido)")
    groups_count: int = Field(description="Departamentos con presupuesto en el mes")


class DashboardAssigned(BaseModel):
    amount: Money = Field(
        description="Importe asignado hoy a empleados activos; no es un histórico por mes"
    )
    percent_of_budget: float = Field(
        description="Porcentaje sobre el presupuesto global del mes (0 si no hay presupuesto)"
    )


class DashboardConsumed(BaseModel):
    amount: Money = Field(description="Aprobado más pendiente, con fecha dentro del mes")
    approved_amount: Money = Field(description="Gastos aprobados con fecha dentro del mes")
    pending_amount: Money = Field(description="Gastos pendientes con fecha dentro del mes")
    pending_count: int = Field(description="Número de gastos pendientes con fecha dentro del mes")


class DashboardBenefitConsumption(BaseModel):
    benefit_id: int
    benefit_name: str
    amount: Money = Field(description="Aprobado más pendiente, con fecha dentro del mes")


class DashboardDepartment(BaseModel):
    department_id: int
    department_name: str
    currency: str
    allocated_amount: Money = Field(description="Presupuesto asignado al departamento en el mes")
    consumed_amount: Money = Field(description="Aprobado más pendiente del mes de sus empleados")


class DashboardPendingExpense(BaseModel):
    expense_id: int
    description: str
    employee_name: str
    benefit_name: str
    amount: Money
    expense_date: date


class DashboardResponse(BaseModel):
    period: date = Field(description="Primer día del mes consultado")
    has_budget: bool = Field(description="False si el mes no tiene presupuesto global")
    employees: DashboardEmployees
    budget: DashboardBudget
    departments: list[DashboardDepartment]
    assigned: DashboardAssigned
    consumed: DashboardConsumed
    by_benefit: list[DashboardBenefitConsumption]
    pending: list[DashboardPendingExpense] = Field(
        description="Vista previa de la cola de revisión, del más antiguo al más reciente"
    )
    pending_total_count: int = Field(
        description="Total de gastos pendientes de cualquier mes (botón Revisar gastos)"
    )
