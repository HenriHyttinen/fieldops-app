# Project Brief: FieldOps

## 1. Background

FieldOps simulates a field reporting system used by organizations. A user reports an observation (for example a safety, quality, or maintenance issue), creates a task from that observation, and tracks progress until closure.

## 2. Project Goal

Build a web application that demonstrates junior-level production fundamentals:
- authentication and authorization
- REST API design
- relational data modeling
- workflow/status logic
- dashboard visualization

## 3. User Roles

- `admin`: can access all records, manage tasks, and update statuses
- `user`: can create observations, view assigned tasks, and update allowed fields

## 4. MVP Scope

### 4.1 Auth
- register
- login
- JWT token flow

### 4.2 Observations
- create observation
- list observations
- filter observations
- update observation status

### 4.3 Tasks
- create task from observation
- assign user
- update task status
- add notes

### 4.4 Dashboard
- open observations
- resolved observations
- observations by category
- overdue tasks

## 5. Core Workflow

1. User creates an observation.
2. Observation starts in `open` status.
3. A task is created and assigned to a user.
4. Task progresses: `open` -> `in_progress` -> `resolved` -> `closed`.
5. Dashboard surfaces current status and key metrics.

## 6. Standardized Enums

### Observation categories
- `safety`
- `quality`
- `maintenance`
- `incident`

### Task statuses
- `open`
- `in_progress`
- `resolved`
- `closed`

## 7. API Contract (MVP)

### Auth
- `POST /api/auth/register`
- `POST /api/auth/login`

### Observations
- `GET /api/observations`
- `POST /api/observations`
- `GET /api/observations/{id}`
- `PATCH /api/observations/{id}`

### Tasks
- `POST /api/tasks`
- `GET /api/tasks`
- `PATCH /api/tasks/{id}`

### Dashboard
- `GET /api/dashboard`

## 8. Data Model

### Users
`id`, `email`, `password_hash`, `role`, `created_at`

### Observations
`id`, `title`, `description`, `category`, `priority`, `location`, `status`, `created_by`, `created_at`

### Tasks
`id`, `observation_id`, `assigned_user`, `status`, `due_date`, `notes`, `created_at`

### Attachments (bonus)
`id`, `observation_id`, `file_path`, `created_at`

## 9. Definition of Done

- user can register and log in with JWT
- observation minimum CRUD works (create/list/get/patch)
- task creation and status updates work
- dashboard exposes the four required metrics
- repository includes clear README and setup instructions
- project runs locally without manual hacks

## 10. Delivery Plan (2 Weeks)

### Week 1
- backend project setup
- PostgreSQL + SQLAlchemy models
- auth, observation, and task endpoints
- base validation and error handling

### Week 2
- React frontend
- dashboard and list/detail views
- UI status updates
- testing, documentation, screenshots

## 11. Bonus Scope (If Time Allows)

- image attachments
- webhook on observation creation (Slack/Teams)
- unit tests for critical workflow transitions

## 12. Recruiter Signal

This project demonstrates:
- product-minded domain modeling (domain -> data -> workflow)
- ability to break requirements into deliverable MVP scope
- ability to deliver a documented and maintainable system
