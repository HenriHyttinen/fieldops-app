from datetime import UTC, datetime

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import Select, func, select
from sqlalchemy.orm import Session

from app.deps import get_current_user, get_db
from app.models import Observation, User
from app.schemas import (
    ErrorResponse,
    ObservationCategory,
    ObservationCreate,
    ObservationListResponse,
    ObservationOut,
    ObservationPatchResponse,
    ObservationUpdate,
    Priority,
    Status,
)

router = APIRouter(prefix="/api/observations", tags=["Observations"])


def _query_observations_for_user(user: User) -> Select[tuple[Observation]]:
    stmt = select(Observation)
    if user.role != "admin":
        stmt = stmt.where(Observation.created_by == user.id)
    return stmt


@router.post("", response_model=ObservationOut, status_code=status.HTTP_201_CREATED)
def create_observation(
    payload: ObservationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ObservationOut:
    obs = Observation(
        title=payload.title,
        description=payload.description,
        category=payload.category.value,
        priority=payload.priority.value,
        location=payload.location,
        status=Status.open.value,
        created_by=current_user.id,
    )
    db.add(obs)
    db.commit()
    db.refresh(obs)
    return obs


@router.get("", response_model=ObservationListResponse)
def list_observations(
    status: Status | None = None,
    category: ObservationCategory | None = None,
    priority: Priority | None = None,
    created_by: int | None = None,
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ObservationListResponse:
    stmt = _query_observations_for_user(current_user)

    if status:
        stmt = stmt.where(Observation.status == status.value)
    if category:
        stmt = stmt.where(Observation.category == category.value)
    if priority:
        stmt = stmt.where(Observation.priority == priority.value)
    if created_by is not None:
        if current_user.role != "admin" and created_by != current_user.id:
            raise HTTPException(status_code=403, detail="Not allowed to filter by another user")
        stmt = stmt.where(Observation.created_by == created_by)

    total_stmt = select(func.count()).select_from(stmt.subquery())
    total = db.scalar(total_stmt) or 0

    items = db.scalars(stmt.order_by(Observation.created_at.desc()).offset(offset).limit(limit)).all()

    return ObservationListResponse(items=items, total=total, limit=limit, offset=offset)


@router.get(
    "/{observation_id}",
    response_model=ObservationOut,
    responses={404: {"model": ErrorResponse, "description": "Observation not found."}},
)
def get_observation(
    observation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ObservationOut:
    obs = db.get(Observation, observation_id)
    if obs is None:
        raise HTTPException(status_code=404, detail="Observation not found")
    if current_user.role != "admin" and obs.created_by != current_user.id:
        raise HTTPException(status_code=403, detail="Not allowed to access this observation")
    return obs


@router.patch(
    "/{observation_id}",
    response_model=ObservationPatchResponse,
    responses={404: {"model": ErrorResponse, "description": "Observation not found."}},
)
def update_observation(
    observation_id: int,
    payload: ObservationUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ObservationPatchResponse:
    obs = db.get(Observation, observation_id)
    if obs is None:
        raise HTTPException(status_code=404, detail="Observation not found")
    if current_user.role != "admin" and obs.created_by != current_user.id:
        raise HTTPException(status_code=403, detail="Not allowed to update this observation")

    updates = payload.model_dump(exclude_unset=True)
    if not updates:
        raise HTTPException(status_code=400, detail="No fields provided for update")

    if "status" in updates:
        obs.status = updates["status"].value
    if "priority" in updates:
        obs.priority = updates["priority"].value
    if "description" in updates:
        obs.description = updates["description"]
    if "location" in updates:
        obs.location = updates["location"]

    db.add(obs)
    db.commit()
    db.refresh(obs)

    return ObservationPatchResponse(
        id=obs.id,
        status=Status(obs.status),
        priority=Priority(obs.priority),
        updated_at=datetime.now(UTC),
    )
