import json
from datetime import UTC, datetime
from pathlib import Path
from uuid import uuid4

from fastapi import APIRouter, Depends, File, HTTPException, Query, Request, UploadFile, status
from sqlalchemy import Select, func, select
from sqlalchemy.orm import Session

from app.activity import record_activity
from app.config import settings
from app.deps import get_current_user, get_db
from app.models import ActivityLog, Observation, ObservationAttachment, ObservationComment, User
from app.schemas import (
    ActivityLogOut,
    ErrorResponse,
    ObservationAttachmentOut,
    ObservationCategory,
    ObservationCommentCreate,
    ObservationCommentOut,
    ObservationCreate,
    ObservationListResponse,
    ObservationOut,
    ObservationPatchResponse,
    ObservationUpdate,
    Priority,
    Status,
)
from app.webhooks import send_observation_webhook, should_notify_for_observation

router = APIRouter(prefix="/api/observations", tags=["Observations"])
ALLOWED_ATTACHMENT_TYPES = {"image/jpeg", "image/png", "image/webp", "image/gif"}


def _build_attachment_response(request: Request, attachment: ObservationAttachment) -> ObservationAttachmentOut:
    return ObservationAttachmentOut(
        id=attachment.id,
        observation_id=attachment.observation_id,
        file_path=attachment.file_path,
        file_url=str(request.base_url).rstrip("/") + f"/{attachment.file_path}",
        original_filename=attachment.original_filename,
        content_type=attachment.content_type,
        created_by=attachment.created_by,
        created_at=attachment.created_at,
    )


def _get_accessible_observation(observation_id: int, db: Session, current_user: User) -> Observation:
    obs = db.get(Observation, observation_id)
    if obs is None:
        raise HTTPException(status_code=404, detail="Observation not found")
    if current_user.role != "admin" and obs.created_by != current_user.id:
        raise HTTPException(status_code=403, detail="Not allowed to access this observation")
    return obs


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
    db.flush()
    record_activity(
        db,
        entity_type="observation",
        entity_id=obs.id,
        observation_id=obs.id,
        action="observation_created",
        performed_by=current_user.id,
        metadata={
            "category": obs.category,
            "priority": obs.priority,
            "status": obs.status,
        },
    )
    if should_notify_for_observation(obs):
        try:
            webhook_result = send_observation_webhook(obs, current_user)
            record_activity(
                db,
                entity_type="webhook",
                entity_id=obs.id,
                observation_id=obs.id,
                action="observation_webhook_sent",
                performed_by=current_user.id,
                metadata=webhook_result,
            )
        except Exception as exc:
            record_activity(
                db,
                entity_type="webhook",
                entity_id=obs.id,
                observation_id=obs.id,
                action="observation_webhook_failed",
                performed_by=current_user.id,
                metadata={
                    "target": settings.observation_webhook_url,
                    "error": str(exc),
                },
            )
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
    return _get_accessible_observation(observation_id, db, current_user)


@router.get(
    "/{observation_id}/activity",
    response_model=list[ActivityLogOut],
    responses={404: {"model": ErrorResponse, "description": "Observation not found."}},
)
def get_observation_activity(
    observation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[ActivityLogOut]:
    _get_accessible_observation(observation_id, db, current_user)

    stmt = (
        select(ActivityLog)
        .where(ActivityLog.observation_id == observation_id)
        .order_by(ActivityLog.created_at.desc())
    )
    items = db.scalars(stmt).all()
    return [
        ActivityLogOut(
            id=item.id,
            entity_type=item.entity_type,
            entity_id=item.entity_id,
            observation_id=item.observation_id,
            action=item.action,
            performed_by=item.performed_by,
            metadata=json.loads(item.metadata_json),
            created_at=item.created_at,
        )
        for item in items
    ]


@router.get(
    "/{observation_id}/attachments",
    response_model=list[ObservationAttachmentOut],
    responses={404: {"model": ErrorResponse, "description": "Observation not found."}},
)
def list_observation_attachments(
    observation_id: int,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[ObservationAttachmentOut]:
    _get_accessible_observation(observation_id, db, current_user)

    stmt = (
        select(ObservationAttachment)
        .where(ObservationAttachment.observation_id == observation_id)
        .order_by(ObservationAttachment.created_at.desc())
    )
    items = db.scalars(stmt).all()
    return [_build_attachment_response(request, item) for item in items]


@router.post(
    "/{observation_id}/attachments",
    response_model=ObservationAttachmentOut,
    status_code=status.HTTP_201_CREATED,
    responses={404: {"model": ErrorResponse, "description": "Observation not found."}},
)
def create_observation_attachment(
    observation_id: int,
    request: Request,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ObservationAttachmentOut:
    _get_accessible_observation(observation_id, db, current_user)

    if not file.filename:
        raise HTTPException(status_code=400, detail="Attachment filename is required")
    if file.content_type not in ALLOWED_ATTACHMENT_TYPES:
        raise HTTPException(status_code=400, detail="Only image uploads are supported")

    suffix = Path(file.filename).suffix.lower() or ".bin"
    uploads_root = Path(settings.uploads_dir)
    observation_dir = uploads_root / "observations" / str(observation_id)
    observation_dir.mkdir(parents=True, exist_ok=True)

    stored_name = f"{uuid4().hex}{suffix}"
    target_path = observation_dir / stored_name
    with target_path.open("wb") as output_file:
        output_file.write(file.file.read())

    relative_path = target_path.relative_to(uploads_root).as_posix()
    attachment = ObservationAttachment(
        observation_id=observation_id,
        file_path=f"uploads/{relative_path}",
        original_filename=file.filename,
        content_type=file.content_type,
        created_by=current_user.id,
    )
    db.add(attachment)
    db.flush()
    record_activity(
        db,
        entity_type="observation_attachment",
        entity_id=attachment.id,
        observation_id=observation_id,
        action="observation_attachment_added",
        performed_by=current_user.id,
        metadata={
            "file_path": attachment.file_path,
            "content_type": attachment.content_type,
            "original_filename": attachment.original_filename,
        },
    )
    db.commit()
    db.refresh(attachment)
    return _build_attachment_response(request, attachment)


@router.get(
    "/{observation_id}/comments",
    response_model=list[ObservationCommentOut],
    responses={404: {"model": ErrorResponse, "description": "Observation not found."}},
)
def list_observation_comments(
    observation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[ObservationCommentOut]:
    _get_accessible_observation(observation_id, db, current_user)

    stmt = (
        select(ObservationComment)
        .where(ObservationComment.observation_id == observation_id)
        .order_by(ObservationComment.created_at.desc())
    )
    return db.scalars(stmt).all()


@router.post(
    "/{observation_id}/comments",
    response_model=ObservationCommentOut,
    status_code=status.HTTP_201_CREATED,
    responses={404: {"model": ErrorResponse, "description": "Observation not found."}},
)
def create_observation_comment(
    observation_id: int,
    payload: ObservationCommentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ObservationCommentOut:
    _get_accessible_observation(observation_id, db, current_user)

    comment = ObservationComment(
        observation_id=observation_id,
        content=payload.content,
        created_by=current_user.id,
    )
    db.add(comment)
    db.flush()
    record_activity(
        db,
        entity_type="observation_comment",
        entity_id=comment.id,
        observation_id=observation_id,
        action="observation_comment_added",
        performed_by=current_user.id,
        metadata={"content": payload.content},
    )
    db.commit()
    db.refresh(comment)
    return comment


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
    obs = _get_accessible_observation(observation_id, db, current_user)

    updates = payload.model_dump(exclude_unset=True)
    if not updates:
        raise HTTPException(status_code=400, detail="No fields provided for update")

    change_log: dict[str, dict[str, str]] = {}
    if "status" in updates:
        change_log["status"] = {"from": obs.status, "to": updates["status"].value}
        obs.status = updates["status"].value
    if "priority" in updates:
        change_log["priority"] = {"from": obs.priority, "to": updates["priority"].value}
        obs.priority = updates["priority"].value
    if "description" in updates:
        change_log["description"] = {"from": obs.description, "to": updates["description"]}
        obs.description = updates["description"]
    if "location" in updates:
        change_log["location"] = {"from": obs.location, "to": updates["location"]}
        obs.location = updates["location"]

    db.add(obs)
    record_activity(
        db,
        entity_type="observation",
        entity_id=obs.id,
        observation_id=obs.id,
        action="observation_updated",
        performed_by=current_user.id,
        metadata=change_log,
    )
    db.commit()
    db.refresh(obs)

    return ObservationPatchResponse(
        id=obs.id,
        status=Status(obs.status),
        priority=Priority(obs.priority),
        updated_at=datetime.now(UTC),
    )
