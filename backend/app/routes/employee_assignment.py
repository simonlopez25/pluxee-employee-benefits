from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Path
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import require_admin
from app.routes._responses import error_conflict, error_not_found, error_validation
from app.schemas.employee_assignment import (
    AssignPackageResult,
    EmployeeAssignmentResponse,
    EmployeeAssignmentRow,
    EmployeeAssignmentUpdate,
)
from app.services import employee_assignment_service

router = APIRouter(tags=["assignments"])

_ERROR_PACKAGE_NOT_FOUND = error_not_found("404 - Paquete no encontrado", "Paquete no encontrado")
_ERROR_ASSIGNMENT_NOT_FOUND = error_not_found(
    "404 - Asignación no encontrada",
    "Asignación no encontrada",
)
_ERROR_CONFLICT = error_conflict(
    "409 - Paquete inactivo, mes sin presupuesto o presupuesto insuficiente",
    "No hay presupuesto suficiente en el departamento para este mes",
)

_ERROR_VALIDATION = error_validation(
    loc=["body", "assigned_amount"],
    msg="Input should be greater than or equal to 0",
    error_type="greater_than_equal",
)

PackageIdPath = Annotated[int, Path(description="Id del paquete")]
AssignmentIdPath = Annotated[int, Path(description="Id de la asignación")]


@router.get(
    "/packages/{package_id}/assignments",
    response_model=list[EmployeeAssignmentRow],
    summary="Empleados del departamento y si tienen el paquete",
    responses={404: _ERROR_PACKAGE_NOT_FOUND},
)
def list_package_assignments(
    package_id: PackageIdPath,
    _=Depends(require_admin),
    db: Session = Depends(get_db),
) -> list[EmployeeAssignmentRow]:
    return employee_assignment_service.list_package_assignments(db, package_id)


@router.post(
    "/packages/{package_id}/assignments",
    response_model=AssignPackageResult,
    summary="Asigna el paquete a los empleados de su departamento",
    responses={404: _ERROR_PACKAGE_NOT_FOUND, 409: _ERROR_CONFLICT},
)
def assign_package(
    package_id: PackageIdPath,
    _=Depends(require_admin),
    db: Session = Depends(get_db),
) -> AssignPackageResult:
    return employee_assignment_service.assign_package(db, package_id)


@router.patch(
    "/employee-assignments/{assignment_id}",
    response_model=EmployeeAssignmentResponse,
    summary="Ajusta el importe de un empleado",
    responses={404: _ERROR_ASSIGNMENT_NOT_FOUND, 409: _ERROR_CONFLICT, 422: _ERROR_VALIDATION},
)
def update_assigned_amount(
    assignment_id: AssignmentIdPath,
    payload: EmployeeAssignmentUpdate,
    _=Depends(require_admin),
    db: Session = Depends(get_db),
) -> EmployeeAssignmentResponse:
    return employee_assignment_service.update_assigned_amount(
        db, assignment_id, payload.assigned_amount
    )
