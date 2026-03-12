from datetime import UTC, datetime, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.activity import record_activity
from app.models import Observation, ObservationComment, Task, User
from app.security import hash_password


def seed_demo_data(db: Session) -> None:
    existing_admin = db.scalar(select(User).where(User.email == "admin@example.com"))
    if existing_admin:
        return

    now = datetime.now(UTC)

    admin = User(
      email="admin@example.com",
      password_hash=hash_password("AdminPass123!"),
      role="admin",
    )
    user = User(
      email="operator@example.com",
      password_hash=hash_password("UserPass123!"),
      role="user",
    )

    db.add_all([admin, user])
    db.flush()

    observations = [
        Observation(
            title="Forklift aisle blocked by pallet stack",
            description="Two stacked pallets are narrowing the aisle near inbound receiving.",
            category="safety",
            priority="high",
            location="Warehouse A / Inbound",
            status="open",
            created_by=user.id,
            created_at=now - timedelta(hours=7),
        ),
        Observation(
            title="Packaging labels misaligned on line 2",
            description="Label placement is offset by roughly 15 mm on finished units.",
            category="quality",
            priority="medium",
            location="Packaging / Line 2",
            status="in_progress",
            created_by=user.id,
            created_at=now - timedelta(days=1, hours=2),
        ),
        Observation(
            title="Oil residue under compressor bay",
            description="Small but recurring oil residue visible under compressor housing.",
            category="maintenance",
            priority="critical",
            location="Utility Room / Compressor Bay",
            status="resolved",
            created_by=admin.id,
            created_at=now - timedelta(days=2, hours=4),
        ),
        Observation(
            title="Unplanned shutdown on sorting lane",
            description="Lane stopped twice during afternoon shift and required manual reset.",
            category="incident",
            priority="high",
            location="Sorting Area / Lane 4",
            status="open",
            created_by=admin.id,
            created_at=now - timedelta(hours=20),
        ),
    ]

    db.add_all(observations)
    db.flush()

    tasks = [
        Task(
            observation_id=observations[0].id,
            assigned_user=admin.id,
            status="open",
            due_date=now + timedelta(days=1),
            notes="Clear obstruction and review aisle discipline with shift lead.",
            created_at=now - timedelta(hours=6),
        ),
        Task(
            observation_id=observations[1].id,
            assigned_user=user.id,
            status="in_progress",
            due_date=now + timedelta(hours=6),
            notes="Check guide rails and recalibrate label applicator.",
            created_at=now - timedelta(hours=18),
        ),
        Task(
            observation_id=observations[2].id,
            assigned_user=admin.id,
            status="resolved",
            due_date=now - timedelta(hours=10),
            notes="Seal inspected and residue cleaned. Monitoring for recurrence.",
            created_at=now - timedelta(days=2),
        ),
        Task(
            observation_id=observations[3].id,
            assigned_user=user.id,
            status="open",
            due_date=now - timedelta(hours=2),
            notes="Investigate root cause of shutdown and capture controller logs.",
            created_at=now - timedelta(hours=10),
        ),
    ]

    db.add_all(tasks)
    db.flush()

    comments = [
        ObservationComment(
            observation_id=observations[0].id,
            content="Maintenance team informed and requested to clear the inbound aisle.",
            created_by=admin.id,
            created_at=now - timedelta(hours=5),
        ),
        ObservationComment(
            observation_id=observations[1].id,
            content="Issue verified on-site during the afternoon shift.",
            created_by=user.id,
            created_at=now - timedelta(hours=14),
        ),
        ObservationComment(
            observation_id=observations[2].id,
            content="Temporary fix applied while waiting for final inspection result.",
            created_by=admin.id,
            created_at=now - timedelta(days=1, hours=3),
        ),
    ]

    db.add_all(comments)

    seed_events = [
        (
            "observation",
            observations[0].id,
            observations[0].id,
            "observation_created",
            user.id,
            {"category": "safety", "priority": "high", "status": "open"},
            now - timedelta(hours=7),
        ),
        (
            "task",
            tasks[0].id,
            observations[0].id,
            "task_created",
            admin.id,
            {"assigned_user": admin.id, "status": "open"},
            now - timedelta(hours=6),
        ),
        (
            "observation",
            observations[1].id,
            observations[1].id,
            "observation_updated",
            user.id,
            {"status": {"from": "open", "to": "in_progress"}},
            now - timedelta(hours=18),
        ),
        (
            "task",
            tasks[1].id,
            observations[1].id,
            "task_status_changed",
            user.id,
            {"from": "open", "to": "in_progress"},
            now - timedelta(hours=12),
        ),
        (
            "task",
            tasks[2].id,
            observations[2].id,
            "task_status_changed",
            admin.id,
            {"from": "in_progress", "to": "resolved"},
            now - timedelta(days=1),
        ),
    ]

    for entity_type, entity_id, observation_id, action, performed_by, metadata, created_at in seed_events:
        entry = record_activity(
            db,
            entity_type=entity_type,
            entity_id=entity_id,
            observation_id=observation_id,
            action=action,
            performed_by=performed_by,
            metadata=metadata,
        )
        entry.created_at = created_at

    db.commit()
