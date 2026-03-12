# FieldOps – Observation & Incident Reporting System

FieldOps is a web-based SaaS-style application where users report observations, create tasks from those observations, and track resolution progress.

The idea behind the project is to model a simple internal tool that could be used for safety, quality, maintenance, or incident reporting. An observation can be reported, turned into a task, assigned to someone, and then tracked through its lifecycle.

## Tech Stack

- Backend: FastAPI, SQLAlchemy
- Database: PostgreSQL
- Frontend: React (Vite)
- Authentication: JWT
- DevOps (recommended): Docker + Docker Compose
- Frontend runtime: Vite + React

## Core Workflow

1. A user reports an observation from the field.
2. The observation is categorized and prioritized.
3. A task can be created from the observation.
4. The task is assigned to a responsible user.
5. The task progresses through its lifecycle (`open` -> `in_progress` -> `resolved`).
6. The dashboard reflects operational metrics in real time.

## MVP Features

1. Users
- user registration
- user login
- JWT authentication
- roles: `admin`, `user`
- admin user directory

2. Observations
- create observation
- list observations
- filter observations (category, status, priority)
- update observation status

3. Tasks
- create task from observation
- assign responsible user
- update task status
- add notes

4. Dashboard
- open observations
- resolved observations
- observations by category
- overdue tasks

5. Attachments
- upload an image to an observation

## High-Level Architecture

- Frontend (React) consumes backend REST API
- Backend (FastAPI) handles business logic and JWT authentication
- PostgreSQL stores users, observations, tasks, comments, activity logs, and attachments
- SQLAlchemy manages the ORM/data access layer

```text
React frontend
      |
      v
FastAPI REST API
      |
      v
PostgreSQL database
```

## API Endpoints (MVP)

### Auth
- `POST /api/auth/register`
- `POST /api/auth/login`

### Observations
- `GET /api/observations`
- `POST /api/observations`
- `GET /api/observations/{id}`
- `PATCH /api/observations/{id}`
- `GET /api/observations/{id}/comments`
- `POST /api/observations/{id}/comments`
- `GET /api/observations/{id}/activity`
- `GET /api/observations/{id}/attachments`
- `POST /api/observations/{id}/attachments`

### Tasks
- `POST /api/tasks`
- `GET /api/tasks`
- `PATCH /api/tasks/{id}`

### Users
- `GET /api/users`

### Dashboard
- `GET /api/dashboard`

Detailed request/response examples are documented in [docs/API.md](docs/API.md).

## Data Model

### Users
- `id`
- `email`
- `password_hash`
- `role`
- `created_at`

### Observations
- `id`
- `title`
- `description`
- `category`
- `priority`
- `location`
- `status`
- `created_by`
- `created_at`

### Tasks
- `id`
- `observation_id`
- `assigned_user`
- `status`
- `due_date`
- `notes`
- `created_at`

### Attachments
- `id`
- `observation_id`
- `file_path`
- `original_filename`
- `content_type`
- `created_by`
- `created_at`

## Frontend Views

- Login
- Dashboard
- Observation list + filters
- Observation detail + editing panel
- Follow-up notes + activity log
- Attachment upload + preview
- Create observation form
- Task list + status updates
- Admin users directory

## Setup (Current Baseline)

### Quick Start (Docker)

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
docker compose up --build
```

Endpoints:
- API root: `http://localhost:8001`
- Swagger UI: `http://localhost:8001/docs`
- ReDoc: `http://localhost:8001/redoc`
- Frontend: `http://localhost:5173`

Demo accounts created automatically on first startup:
- `admin@example.com` / `AdminPass123!`
- `operator@example.com` / `UserPass123!`

## Demo

If you want to present the project quickly, the easiest flow is:

1. Start the stack with Docker and open `http://localhost:5173`
2. Sign in as `admin@example.com`
3. Open the dashboard to show current metrics and category breakdown
4. Open observations and select an existing item to show the detail/edit workflow
5. Open tasks to show assignment, due dates, and status progression

Recommended demo path:
- start as `admin` to show the full dataset and task management flow
- switch to `operator@example.com` to show the role-scoped user view
- edit an observation status or priority and then return to the dashboard to show the data refresh

### Backend Local Run (No Docker)

```bash
cd backend
cp .env.example .env
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

### Frontend Local Run (No Docker)

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

## Current Status

- backend is running with FastAPI and SQLAlchemy
- JWT authentication is in place for `register` and `login`
- observations and tasks are stored in the database
- dashboard metrics are calculated from live data
- React frontend is wired to login, dashboard, observations, and tasks flows
- admin users can inspect registered accounts in a dedicated view
- observations support a dedicated detail/edit flow with related task context
- observation detail supports follow-up notes, activity history, and image attachments

## What To Show

- login with seeded admin and user accounts
- dashboard metrics populated from backend data
- observation detail and editing workflow
- task creation, assignment, and status updates
- role-based access differences between admin and user

## Screenshots

### Login

![Login screen](docs/screenshots/login.png)

### Dashboard

![Dashboard](docs/screenshots/dashboard.png)

### Observation List

![Observation list](docs/screenshots/observation-list.png)

### Observation Edit

![Observation edit](docs/screenshots/observation-options.png)

### Tasks

![Tasks view](docs/screenshots/tasks.png)

### Users

![Users view](docs/screenshots/users.png)

## Documentation

- project brief: [docs/PROJECT_BRIEF.md](docs/PROJECT_BRIEF.md)
- API documentation: [docs/API.md](docs/API.md)
- demo walkthrough: [docs/DEMO.md](docs/DEMO.md)
- screenshots: `docs/screenshots/`

## Next Steps

- tighten validation, tests, and seed data for presentation use
- improve task editing and richer task/observation cross-linking

## Engineering Focus

This project focuses on:

- SaaS-style workflow modeling for operational reporting
- REST API design using FastAPI
- relational data modeling with PostgreSQL
- role-based access control with JWT authentication
- dashboard metrics aggregation
- React frontend consuming a backend API
- containerized development with Docker Compose
