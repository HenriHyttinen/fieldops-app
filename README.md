# FieldOps – Observation & Incident Reporting System

FieldOps is a web-based SaaS-style application where users report observations, create tasks from those observations, and track resolution progress.

This project is designed as a junior developer portfolio piece to demonstrate practical skills in:
- REST API design and implementation
- authentication and role-based access control
- workflow and status transition logic
- relational database modeling
- modern React UI and dashboard development

## Tech Stack

- Backend: FastAPI, SQLAlchemy
- Database: PostgreSQL
- Frontend: React (Vite)
- Authentication: JWT
- DevOps (recommended): Docker + Docker Compose

## MVP Features

1. Users
- user registration
- user login
- JWT authentication
- roles: `admin`, `user`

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

5. Attachments (bonus)
- attach an image to an observation

## High-Level Architecture

- Frontend (React) consumes backend REST API
- Backend (FastAPI) handles business logic and JWT authentication
- PostgreSQL stores users, observations, tasks, and attachments
- SQLAlchemy manages the ORM/data access layer

## API Endpoints (MVP)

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
- `created_at`

## Frontend Views

- Login
- Dashboard
- Observation list + filters
- Observation detail
- Create observation form
- Task list + status updates

## Setup (Current Baseline)

### Quick Start (Docker)

```bash
cp backend/.env.example backend/.env
docker compose up --build
```

Backend endpoints:
- API root: `http://localhost:8000`
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

### Backend Local Run (No Docker)

```bash
cd backend
cp .env.example .env
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

## Current Implementation Status

- implemented backend with FastAPI + SQLAlchemy models (`users`, `observations`, `tasks`)
- implemented JWT authentication (`register`, `login`, bearer token protection)
- implemented role-aware access control (`admin` and `user`)
- implemented filtered list endpoints for observations and tasks
- implemented dashboard metrics from live database queries

## Documentation

- Clear project baseline brief: [docs/PROJECT_BRIEF.md](docs/PROJECT_BRIEF.md)
- API documentation with examples: [docs/API.md](docs/API.md)
- Screenshots: `docs/screenshots/` (to be added during implementation)

## Realistic Timeline

Week 1
- backend foundation
- database and models
- auth + observations + tasks API

Week 2
- frontend views
- dashboard
- final polish, testing, README updates

## What This Shows to Recruiters

- ability to design a realistic domain data model
- ability to implement a clean REST API
- ability to build workflow logic (observation -> task -> resolved)
- ability to create a practical dashboard
- ability to produce professional project documentation
