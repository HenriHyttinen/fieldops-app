import json
from typing import Any

from sqlalchemy.orm import Session

from app.models import ActivityLog


def record_activity(
    db: Session,
    *,
    entity_type: str,
    entity_id: int,
    observation_id: int,
    action: str,
    performed_by: int,
    metadata: dict[str, Any] | None = None,
) -> ActivityLog:
    entry = ActivityLog(
        entity_type=entity_type,
        entity_id=entity_id,
        observation_id=observation_id,
        action=action,
        performed_by=performed_by,
        metadata_json=json.dumps(metadata or {}, sort_keys=True),
    )
    db.add(entry)
    return entry
