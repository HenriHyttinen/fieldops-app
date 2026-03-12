# Backend (FastAPI)

## Run with Docker (recommended)

From project root:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
docker compose up --build
```

Demo accounts on first startup:

- `admin@fieldops.local` / `AdminPass123!`
- `operator@fieldops.local` / `UserPass123!`

## Run locally (without Docker)

```bash
cd backend
cp .env.example .env
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

## Docs

- OpenAPI JSON: `http://localhost:8000/openapi.json`
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## Notes

- Default `.env` in this repository is development-only.
- PostgreSQL is the default target database in Docker.
- SQLite fallback works locally if `DATABASE_URL=sqlite:///./fieldops.db`.
