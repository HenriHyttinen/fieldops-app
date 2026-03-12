import httpx

from app.config import settings
from app.models import Observation, User


def should_notify_for_observation(observation: Observation) -> bool:
    return observation.priority in {"high", "critical"}


def send_observation_webhook(observation: Observation, actor: User) -> dict[str, object]:
    webhook_url = settings.observation_webhook_url.strip()
    if not webhook_url or not should_notify_for_observation(observation):
        return {"attempted": False, "sent": False, "reason": "disabled"}

    payload = {
        "event": "observation.created",
        "observation": {
            "id": observation.id,
            "title": observation.title,
            "category": observation.category,
            "priority": observation.priority,
            "status": observation.status,
            "location": observation.location,
            "created_at": observation.created_at.isoformat(),
        },
        "actor": {
            "id": actor.id,
            "email": actor.email,
            "role": actor.role,
        },
    }

    with httpx.Client(timeout=settings.observation_webhook_timeout_seconds) as client:
        response = client.post(webhook_url, json=payload)
        response.raise_for_status()

    return {
        "attempted": True,
        "sent": True,
        "status_code": response.status_code,
        "target": webhook_url,
    }
