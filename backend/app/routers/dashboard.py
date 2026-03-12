from datetime import UTC, datetime

from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.deps import get_current_user, get_db
from app.models import Observation, Task, User
from app.schemas import DashboardResponse, ObservationCategory, Status

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])


@router.get("", response_model=DashboardResponse)
def get_dashboard(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> DashboardResponse:
    if current_user.role != "admin":
        # For user role, dashboard is scoped to own observations and assigned tasks.
        open_observations = (
            db.scalar(
                select(func.count()).select_from(Observation).where(
                    Observation.created_by == current_user.id,
                    Observation.status == Status.open.value,
                )
            )
            or 0
        )
        resolved_observations = (
            db.scalar(
                select(func.count()).select_from(Observation).where(
                    Observation.created_by == current_user.id,
                    Observation.status == Status.resolved.value,
                )
            )
            or 0
        )
        overdue_tasks = (
            db.scalar(
                select(func.count()).select_from(Task).where(
                    Task.assigned_user == current_user.id,
                    Task.due_date < datetime.now(UTC),
                    Task.status.notin_([Status.resolved.value, Status.closed.value]),
                )
            )
            or 0
        )
        category_rows = db.execute(
            select(Observation.category, func.count())
            .where(Observation.created_by == current_user.id)
            .group_by(Observation.category)
        ).all()
    else:
        open_observations = (
            db.scalar(
                select(func.count()).select_from(Observation).where(Observation.status == Status.open.value)
            )
            or 0
        )
        resolved_observations = (
            db.scalar(
                select(func.count()).select_from(Observation).where(Observation.status == Status.resolved.value)
            )
            or 0
        )
        overdue_tasks = (
            db.scalar(
                select(func.count()).select_from(Task).where(
                    Task.due_date < datetime.now(UTC),
                    Task.status.notin_([Status.resolved.value, Status.closed.value]),
                )
            )
            or 0
        )
        category_rows = db.execute(select(Observation.category, func.count()).group_by(Observation.category)).all()

    by_category = {category.value: 0 for category in ObservationCategory}
    for category, count in category_rows:
        by_category[str(category)] = int(count)

    return DashboardResponse(
        open_observations=open_observations,
        resolved_observations=resolved_observations,
        observations_by_category=by_category,
        overdue_tasks=overdue_tasks,
    )
