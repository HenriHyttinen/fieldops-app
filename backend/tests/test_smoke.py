from fastapi.testclient import TestClient
from unittest.mock import patch


def login(client: TestClient, email: str, password: str) -> dict[str, str]:
    response = client.post(
        "/api/auth/login",
        json={"email": email, "password": password},
    )
    assert response.status_code == 200
    payload = response.json()
    return {"Authorization": f"Bearer {payload['access_token']}"}


def test_register_and_login_flow(client: TestClient) -> None:
    register_response = client.post(
        "/api/auth/register",
        json={
            "email": "newuser@example.com",
            "password": "StrongPass123!",
            "role": "user",
        },
    )

    assert register_response.status_code == 201
    assert register_response.json()["email"] == "newuser@example.com"

    login_response = client.post(
        "/api/auth/login",
        json={
            "email": "newuser@example.com",
            "password": "StrongPass123!",
        },
    )

    assert login_response.status_code == 200
    assert login_response.json()["token_type"] == "bearer"


def test_observation_create_list_and_update(client: TestClient) -> None:
    headers = login(client, "operator@example.com", "UserPass123!")

    create_response = client.post(
        "/api/observations",
        json={
            "title": "Loose floor marking near dispatch",
            "description": "Floor marking tape is peeling near dispatch lane entrance.",
            "category": "safety",
            "priority": "medium",
            "location": "Dispatch / Lane Entrance",
        },
        headers=headers,
    )
    assert create_response.status_code == 201
    observation_id = create_response.json()["id"]

    list_response = client.get("/api/observations", headers=headers)
    assert list_response.status_code == 200
    assert any(item["id"] == observation_id for item in list_response.json()["items"])

    patch_response = client.patch(
        f"/api/observations/{observation_id}",
        json={"status": "in_progress", "priority": "high"},
        headers=headers,
    )
    assert patch_response.status_code == 200
    assert patch_response.json()["status"] == "in_progress"
    assert patch_response.json()["priority"] == "high"


def test_high_priority_observation_triggers_webhook_attempt(client: TestClient) -> None:
    headers = login(client, "operator@example.com", "UserPass123!")

    with patch("app.routers.observations.send_observation_webhook") as webhook_mock:
        webhook_mock.return_value = {
            "attempted": True,
            "sent": True,
            "status_code": 200,
            "target": "https://example.test/webhook",
        }
        create_response = client.post(
            "/api/observations",
            json={
                "title": "Hydraulic leak near loading bay",
                "description": "Visible fluid leak close to active forklift path.",
                "category": "safety",
                "priority": "critical",
                "location": "Loading Bay / Gate 2",
            },
            headers=headers,
        )

    assert create_response.status_code == 201
    webhook_mock.assert_called_once()

    observation_id = create_response.json()["id"]
    activity_response = client.get(f"/api/observations/{observation_id}/activity", headers=headers)
    assert activity_response.status_code == 200
    actions = [entry["action"] for entry in activity_response.json()]
    assert "observation_webhook_sent" in actions


def test_medium_priority_observation_skips_webhook(client: TestClient) -> None:
    headers = login(client, "operator@example.com", "UserPass123!")

    with patch("app.routers.observations.send_observation_webhook") as webhook_mock:
        create_response = client.post(
            "/api/observations",
            json={
                "title": "Label roll nearly depleted",
                "description": "Roll is low but production is not blocked.",
                "category": "quality",
                "priority": "medium",
                "location": "Packaging / Line 1",
            },
            headers=headers,
        )

    assert create_response.status_code == 201
    webhook_mock.assert_not_called()


def test_observation_comments_flow(client: TestClient) -> None:
    headers = login(client, "operator@example.com", "UserPass123!")

    list_response = client.get("/api/observations/1/comments", headers=headers)
    assert list_response.status_code == 200
    initial_count = len(list_response.json())

    create_response = client.post(
        "/api/observations/1/comments",
        json={"content": "Area inspected and shift supervisor updated."},
        headers=headers,
    )
    assert create_response.status_code == 201
    assert create_response.json()["content"] == "Area inspected and shift supervisor updated."

    refreshed_response = client.get("/api/observations/1/comments", headers=headers)
    assert refreshed_response.status_code == 200
    comments = refreshed_response.json()
    assert len(comments) == initial_count + 1
    assert comments[0]["content"] == "Area inspected and shift supervisor updated."


def test_observation_attachments_flow(client: TestClient) -> None:
    headers = login(client, "operator@example.com", "UserPass123!")

    list_response = client.get("/api/observations/1/attachments", headers=headers)
    assert list_response.status_code == 200
    assert list_response.json() == []

    create_response = client.post(
        "/api/observations/1/attachments",
        files={"file": ("issue-photo.png", b"fake-image-content", "image/png")},
        headers=headers,
    )
    assert create_response.status_code == 201
    payload = create_response.json()
    assert payload["original_filename"] == "issue-photo.png"
    assert payload["content_type"] == "image/png"
    assert payload["file_url"].endswith(payload["file_path"])

    refreshed_response = client.get("/api/observations/1/attachments", headers=headers)
    assert refreshed_response.status_code == 200
    attachments = refreshed_response.json()
    assert len(attachments) == 1
    assert attachments[0]["original_filename"] == "issue-photo.png"


def test_task_create_update_and_dashboard(client: TestClient) -> None:
    admin_headers = login(client, "admin@example.com", "AdminPass123!")

    tasks_response = client.get("/api/tasks", headers=admin_headers)
    assert tasks_response.status_code == 200
    seed_task = tasks_response.json()["items"][0]

    create_response = client.post(
        "/api/tasks",
        json={
            "observation_id": 1,
            "assigned_user": 2,
            "due_date": "2026-03-15T16:00:00Z",
            "notes": "Confirm aisle is clear and update shift log.",
        },
        headers=admin_headers,
    )
    assert create_response.status_code == 201
    created_task_id = create_response.json()["id"]

    patch_response = client.patch(
        f"/api/tasks/{created_task_id}",
        json={"status": "resolved", "notes": "Cleared and logged."},
        headers=admin_headers,
    )
    assert patch_response.status_code == 200
    assert patch_response.json()["status"] == "resolved"

    existing_patch_response = client.patch(
        f"/api/tasks/{seed_task['id']}",
        json={"status": "in_progress"},
        headers=admin_headers,
    )
    assert existing_patch_response.status_code == 200

    dashboard_response = client.get("/api/dashboard", headers=admin_headers)
    assert dashboard_response.status_code == 200
    body = dashboard_response.json()
    assert "open_observations" in body
    assert "resolved_observations" in body
    assert "overdue_tasks" in body
