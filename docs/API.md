# API Documentation (MVP)

Base URL (local): `http://localhost:8001`
API prefix: `/api`
Auth: JWT Bearer token

## Conventions

- Content type: `application/json`
- Datetime format: ISO 8601 (UTC), example: `2026-03-12T10:30:00Z`
- All protected endpoints require header:
  - `Authorization: Bearer <access_token>`

## Authorization Rules (Current MVP)

- `admin` can access all observations and tasks.
- `admin` can list all users.
- `user` can access own observations and assigned tasks.
- task creation is restricted to `admin`.
- dashboard is role-scoped:
  - `admin`: organization-wide metrics
  - `user`: personal metrics (own observations + assigned tasks)

## Demo Credentials

- `admin@example.com` / `AdminPass123!`
- `operator@example.com` / `UserPass123!`

## Error Response Format

All endpoints may return errors in a consistent shape:

```json
{
  "detail": "Human-readable error message"
}
```

Typical status codes:
- `400 Bad Request`
- `401 Unauthorized`
- `403 Forbidden`
- `404 Not Found`
- `422 Validation Error`
- `500 Internal Server Error`

## Auth

### POST `/api/auth/register`
Create a new user account.

Request:
```json
{
  "email": "user@example.com",
  "password": "StrongPass123!",
  "role": "user"
}
```

Response `201 Created`:
```json
{
  "id": 1,
  "email": "user@example.com",
  "role": "user",
  "created_at": "2026-03-12T10:30:00Z"
}
```

### POST `/api/auth/login`
Authenticate user and return JWT token.

Request:
```json
{
  "email": "user@example.com",
  "password": "StrongPass123!"
}
```

Response `200 OK`:
```json
{
  "access_token": "<jwt_token>",
  "token_type": "bearer",
  "expires_in": 3600,
  "user": {
    "id": 1,
    "email": "user@example.com",
    "role": "user",
    "created_at": "2026-03-12T10:30:00Z"
  }
}
```

## Observations

Observation fields:
- `title`: string
- `description`: string
- `category`: `safety | quality | maintenance | incident`
- `priority`: `low | medium | high | critical`
- `location`: string
- `status`: `open | in_progress | resolved | closed`

### POST `/api/observations`
Create a new observation.

Webhook behavior:
- if `priority` is `high` or `critical` and `OBSERVATION_WEBHOOK_URL` is configured
- backend sends a webhook event after the observation is created
- webhook failures are recorded in the activity log and do not fail the request

Request:
```json
{
  "title": "Oil leak near compressor",
  "description": "Visible leak under compressor #3 in sector B.",
  "category": "maintenance",
  "priority": "high",
  "location": "Plant B / Sector B"
}
```

Response `201 Created`:
```json
{
  "id": 1001,
  "title": "Oil leak near compressor",
  "description": "Visible leak under compressor #3 in sector B.",
  "category": "maintenance",
  "priority": "high",
  "location": "Plant B / Sector B",
  "status": "open",
  "created_by": 1,
  "created_at": "2026-03-12T10:45:00Z"
}
```

### GET `/api/observations`
List observations with optional filters.

Query params (optional):
- `status`
- `category`
- `priority`
- `created_by`
- `limit` (default 20)
- `offset` (default 0)

Example:
`GET /api/observations?status=open&category=safety&limit=10&offset=0`

Response `200 OK`:
```json
{
  "items": [
    {
      "id": 1001,
      "title": "Oil leak near compressor",
      "category": "maintenance",
      "priority": "high",
      "status": "open",
      "location": "Plant B / Sector B",
      "created_by": 1,
      "created_at": "2026-03-12T10:45:00Z"
    }
  ],
  "total": 1,
  "limit": 10,
  "offset": 0
}
```

### GET `/api/observations/{id}`
Get single observation by ID.

Response `200 OK`:
```json
{
  "id": 1001,
  "title": "Oil leak near compressor",
  "description": "Visible leak under compressor #3 in sector B.",
  "category": "maintenance",
  "priority": "high",
  "location": "Plant B / Sector B",
  "status": "open",
  "created_by": 1,
  "created_at": "2026-03-12T10:45:00Z"
}
```

### GET `/api/observations/{id}/activity`
List audit trail entries related to a single observation.

Response `200 OK`:
```json
[
  {
    "id": 1,
    "entity_type": "observation",
    "entity_id": 1,
    "observation_id": 1,
    "action": "observation_created",
    "performed_by": 2,
    "metadata": {
      "category": "safety",
      "priority": "high",
      "status": "open"
    },
    "created_at": "2026-03-12T10:45:00Z"
  }
]
```

### GET `/api/observations/{id}/comments`
List follow-up notes for a single observation.

Response `200 OK`:
```json
[
  {
    "id": 1,
    "observation_id": 1001,
    "content": "Issue verified on-site during the afternoon shift.",
    "created_by": 2,
    "created_at": "2026-03-12T11:30:00Z"
  }
]
```

### POST `/api/observations/{id}/comments`
Add a follow-up note to an observation.

Request:
```json
{
  "content": "Maintenance team informed and temporary fix applied."
}
```

Response `201 Created`:
```json
{
  "id": 2,
  "observation_id": 1001,
  "content": "Maintenance team informed and temporary fix applied.",
  "created_by": 1,
  "created_at": "2026-03-12T11:35:00Z"
}
```

### PATCH `/api/observations/{id}`
Update allowed observation fields (typically status, priority, description, location).

Request:
```json
{
  "status": "in_progress",
  "priority": "critical"
}
```

Response `200 OK`:
```json
{
  "id": 1001,
  "status": "in_progress",
  "priority": "critical",
  "updated_at": "2026-03-12T11:10:00Z"
}
```

## Tasks

Task fields:
- `observation_id`: integer
- `assigned_user`: integer (user id)
- `due_date`: ISO 8601 datetime
- `status`: `open | in_progress | resolved | closed`
- `notes`: string

### POST `/api/tasks`
Create and assign a task from an observation.

Request:
```json
{
  "observation_id": 1001,
  "assigned_user": 2,
  "due_date": "2026-03-15T16:00:00Z",
  "notes": "Inspect compressor seals and report findings."
}
```

Response `201 Created`:
```json
{
  "id": 5001,
  "observation_id": 1001,
  "assigned_user": 2,
  "status": "open",
  "due_date": "2026-03-15T16:00:00Z",
  "notes": "Inspect compressor seals and report findings.",
  "created_at": "2026-03-12T11:00:00Z"
}
```

### GET `/api/tasks`
List tasks with optional filters.

Query params (optional):
- `status`
- `assigned_user`
- `observation_id`
- `overdue` (`true | false`)
- `limit` (default 20)
- `offset` (default 0)

Example:
`GET /api/tasks?status=in_progress&assigned_user=2`

Response `200 OK`:
```json
{
  "items": [
    {
      "id": 5001,
      "observation_id": 1001,
      "assigned_user": 2,
      "status": "in_progress",
      "due_date": "2026-03-15T16:00:00Z",
      "notes": "Compressor inspection started.",
      "created_at": "2026-03-12T11:00:00Z"
    }
  ],
  "total": 1,
  "limit": 20,
  "offset": 0
}
```

### GET `/api/tasks/users`
List assignable users for task creation.

Auth rule:
- admin only

Response `200 OK`:
```json
[
  {
    "id": 1,
    "email": "admin@example.com",
    "role": "admin",
    "created_at": "2026-03-12T10:30:00Z"
  },
  {
    "id": 2,
    "email": "operator@example.com",
    "role": "user",
    "created_at": "2026-03-12T10:31:00Z"
  }
]
```

### PATCH `/api/tasks/{id}`
Update task status, due date, assignee, or notes.

Request:
```json
{
  "status": "resolved",
  "notes": "Seal replaced, no further leak observed."
}
```

Response `200 OK`:
```json
{
  "id": 5001,
  "status": "resolved",
  "notes": "Seal replaced, no further leak observed.",
  "updated_at": "2026-03-13T08:20:00Z"
}
```

## Users

### GET `/api/users`
List users for admin-facing management and assignment workflows.

Response `200 OK`:
```json
[
  {
    "id": 1,
    "email": "admin@example.com",
    "role": "admin",
    "created_at": "2026-03-12T10:30:00Z"
  },
  {
    "id": 2,
    "email": "user@example.com",
    "role": "user",
    "created_at": "2026-03-12T10:31:00Z"
  }
]
```

## Dashboard

### GET `/api/dashboard`
Return dashboard metrics.

Response `200 OK`:
```json
{
  "open_observations": 14,
  "resolved_observations": 37,
  "observations_by_category": {
    "safety": 12,
    "quality": 10,
    "maintenance": 20,
    "incident": 9
  },
  "overdue_tasks": 4
}
```

## Attachments

Supported formats:
- `image/jpeg`
- `image/png`
- `image/webp`
- `image/gif`

### GET `/api/observations/{id}/attachments`
List uploaded image attachments for a single observation.

Response `200 OK`:
```json
[
  {
    "id": 9001,
    "observation_id": 1001,
    "file_path": "uploads/observations/1001/abc123.png",
    "file_url": "http://localhost:8001/uploads/observations/1001/abc123.png",
    "original_filename": "issue-photo.png",
    "content_type": "image/png",
    "created_by": 2,
    "created_at": "2026-03-12T12:00:00Z"
  }
]
```

### POST `/api/observations/{id}/attachments`
Upload a single image attachment for an observation.

Request:
- content type: `multipart/form-data`
- form field: `file`

Response `201 Created`:
```json
{
  "id": 9001,
  "observation_id": 1001,
  "file_path": "uploads/observations/1001/abc123.png",
  "file_url": "http://localhost:8001/uploads/observations/1001/abc123.png",
  "original_filename": "issue-photo.png",
  "content_type": "image/png",
  "created_by": 2,
  "created_at": "2026-03-12T12:00:00Z"
}
```

## Notes for Implementation

- Enforce role checks on update/assign actions.
- Keep status transitions explicit in service layer logic.
- Add OpenAPI tags and endpoint descriptions in FastAPI for generated docs quality.
- Add integration tests for auth flow and workflow-critical endpoints.

## Webhook Event (Current MVP)

Observation creation webhook payload:

```json
{
  "event": "observation.created",
  "observation": {
    "id": 1001,
    "title": "Oil leak near compressor",
    "category": "maintenance",
    "priority": "critical",
    "status": "open",
    "location": "Plant B / Sector B",
    "created_at": "2026-03-12T10:45:00+00:00"
  },
  "actor": {
    "id": 1,
    "email": "operator@example.com",
    "role": "user"
  }
}
```
