from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user, require_admin
from app.models.department import Department
from app.models.user import User
from app.schemas.department import (
    DepartmentCreate,
    DepartmentListResponse,
    DepartmentResponse,
    DepartmentUpdate,
)
from app.services import department_service

router = APIRouter(tags=["departments"])


@router.get(
    "/departments",
    response_model=list[DepartmentListResponse],
    summary="Lista los departamentos",
)
def list_departments(
    is_active: Annotated[
        bool | None, Query(description="Filtra por estado; sin filtro devuelve todos")
    ] = None,
    db: Session = Depends(get_db),
    _=Depends(get_current_user),
) -> list[DepartmentListResponse]:
    return department_service.list_departments(db, is_active=is_active)


@router.get(
    "/departments/{department_id}",
    response_model=DepartmentResponse,
    summary="Devuelve un departamento",
)
def get_department(
    department_id: int,
    db: Session = Depends(get_db),
    _=Depends(get_current_user),
) -> Department:
    return department_service.get_department(db, department_id)


@router.post(
    "/departments",
    response_model=DepartmentResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Crea un departamento",
)
def create_department(
    data: DepartmentCreate,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> Department:
    return department_service.create_department(db, data, admin.id)


@router.put(
    "/departments/{department_id}",
    response_model=DepartmentResponse,
    summary="Edita un departamento",
)
def update_department(
    department_id: int,
    data: DepartmentUpdate,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> Department:
    return department_service.update_department(db, department_id, data, admin.id)


@router.patch(
    "/departments/{department_id}/deactivate",
    response_model=DepartmentResponse,
    summary="Desactiva un departamento (baja lógica)",
)
def deactivate_department(
    department_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> Department:
    return department_service.deactivate_department(db, department_id, admin.id)


@router.patch(
    "/departments/{department_id}/reactivate",
    response_model=DepartmentResponse,
    summary="Reactiva un departamento",
)
def reactivate_department(
    department_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> Department:
    return department_service.reactivate_department(db, department_id, admin.id)
