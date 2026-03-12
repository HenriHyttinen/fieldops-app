from datetime import UTC, datetime

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.activity import record_activity
from app.deps import get_current_user, get_db, require_admin
from app.models import Observation, Task, User
from app.schemas import ErrorResponse, Status, TaskCreate, TaskListResponse, TaskOut, TaskPatchResponse, TaskUpdate, UserResponse

router = APIRouter(prefix="/api/tasks", tags=["Tasks"])


@router.get(
    "/users",
    response_model=list[UserResponse],
    responses={403: {"model": ErrorResponse, "description": "Admin role required."}},
)
def list_assignable_users(
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
) -> list[UserResponse]:
    return db.scalars(select(User).order_by(User.email.asc())).all()


@router.post(
    "",
    response_model=TaskOut,
    status_code=status.HTTP_201_CREATED,
    responses={404: {"model": ErrorResponse, "description": "Observation or assignee not found."}},
)
def create_task(
    payload: TaskCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> TaskOut:
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Only admins can create tasks")

    obs = db.get(Observation, payload.observation_id)
    assignee = db.get(User, payload.assigned_user)
    if obs is None or assignee is None:
        raise HTTPException(status_code=404, detail="Observation or assignee not found")

    task = Task(
        observation_id=payload.observation_id,
        assigned_user=payload.assigned_user,
        due_date=payload.due_date,
        notes=payload.notes,
        status=Status.open.value,
    )
    db.add(task)
    db.flush()
    record_activity(
        db,
        entity_type="task",
        entity_id=task.id,
        observation_id=task.observation_id,
        action="task_created",
        performed_by=current_user.id,
        metadata={
            "assigned_user": task.assigned_user,
            "status": task.status,
            "due_date": task.due_date.isoformat(),
        },
    )
    db.commit()
    db.refresh(task)
    return task


@router.get("", response_model=TaskListResponse)
def list_tasks(
    status: Status | None = None,
    assigned_user: int | None = None,
    observation_id: int | None = None,
    overdue: bool | None = None,
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> TaskListResponse:
    stmt = select(Task)

    if current_user.role != "admin":
        stmt = stmt.where(Task.assigned_user == current_user.id)

    if status:
        stmt = stmt.where(Task.status == status.value)

    if assigned_user is not None:
        if current_user.role != "admin" and assigned_user != current_user.id:
            raise HTTPException(status_code=403, detail="Not allowed to filter another user's tasks")
        stmt = stmt.where(Task.assigned_user == assigned_user)

    if observation_id is not None:
        stmt = stmt.where(Task.observation_id == observation_id)

    if overdue is True:
        stmt = stmt.where(Task.due_date < datetime.now(UTC), Task.status.notin_([Status.resolved.value, Status.closed.value]))
    elif overdue is False:
        stmt = stmt.where((Task.due_date >= datetime.now(UTC)) | (Task.status.in_([Status.resolved.value, Status.closed.value])))

    total_stmt = select(func.count()).select_from(stmt.subquery())
    total = db.scalar(total_stmt) or 0

    items = db.scalars(stmt.order_by(Task.created_at.desc()).offset(offset).limit(limit)).all()

    return TaskListResponse(items=items, total=total, limit=limit, offset=offset)


@router.patch(
    "/{task_id}",
    response_model=TaskPatchResponse,
    responses={404: {"model": ErrorResponse, "description": "Task not found."}},
)
def update_task(
    task_id: int,
    payload: TaskUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> TaskPatchResponse:
    task = db.get(Task, task_id)
    if task is None:
        raise HTTPException(status_code=404, detail="Task not found")

    is_admin = current_user.role == "admin"
    is_assignee = task.assigned_user == current_user.id
    if not is_admin and not is_assignee:
        raise HTTPException(status_code=403, detail="Not allowed to update this task")

    updates = payload.model_dump(exclude_unset=True)
    if not updates:
        raise HTTPException(status_code=400, detail="No fields provided for update")

    activity_events: list[tuple[str, dict[str, object]]] = []
    if "status" in updates:
        activity_events.append(
            (
                "task_status_changed",
                {"from": task.status, "to": updates["status"].value},
            )
        )
        task.status = updates["status"].value
    if "notes" in updates and updates["notes"] is not None:
        activity_events.append(
            (
                "task_notes_updated",
                {"from": task.notes, "to": updates["notes"]},
            )
        )
        task.notes = updates["notes"]

    if "due_date" in updates:
        if not is_admin:
            raise HTTPException(status_code=403, detail="Only admins can change due date")
        activity_events.append(
            (
                "task_due_date_changed",
                {"from": task.due_date.isoformat(), "to": updates["due_date"].isoformat()},
            )
        )
        task.due_date = updates["due_date"]

    if "assigned_user" in updates:
        if not is_admin:
            raise HTTPException(status_code=403, detail="Only admins can reassign tasks")
        new_assignee = db.get(User, updates["assigned_user"])
        if new_assignee is None:
            raise HTTPException(status_code=404, detail="Assignee not found")
        activity_events.append(
            (
                "task_assigned",
                {"from": task.assigned_user, "to": updates["assigned_user"]},
            )
        )
        task.assigned_user = updates["assigned_user"]

    db.add(task)
    for action, metadata in activity_events:
        record_activity(
            db,
            entity_type="task",
            entity_id=task.id,
            observation_id=task.observation_id,
            action=action,
            performed_by=current_user.id,
            metadata=metadata,
        )
    db.commit()
    db.refresh(task)

    return TaskPatchResponse(
        id=task.id,
        status=Status(task.status),
        notes=task.notes,
        updated_at=datetime.now(UTC),
    )
