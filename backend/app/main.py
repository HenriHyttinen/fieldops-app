from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.config import settings
from app.db import SessionLocal, engine
from app.models import Base
from app.routers.auth import router as auth_router
from app.routers.dashboard import router as dashboard_router
from app.routers.observations import router as observations_router
from app.routers.tasks import router as tasks_router
from app.routers.users import router as users_router
from app.seed import seed_demo_data

uploads_dir = Path(settings.uploads_dir)
uploads_dir.mkdir(parents=True, exist_ok=True)

app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description="Observation and incident reporting API.",
    openapi_tags=[
        {"name": "Auth", "description": "User registration and JWT login."},
        {"name": "Observations", "description": "Observation CRUD and filtering."},
        {"name": "Tasks", "description": "Task assignment and workflow status updates."},
        {"name": "Users", "description": "Admin user management views."},
        {"name": "Dashboard", "description": "Aggregated operational metrics."},
    ],
)

origins = [origin.strip() for origin in settings.allowed_origins.split(",") if origin.strip()]
if origins:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )


@app.on_event("startup")
def on_startup() -> None:
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as session:
        seed_demo_data(session)


app.include_router(auth_router)
app.include_router(observations_router)
app.include_router(tasks_router)
app.include_router(users_router)
app.include_router(dashboard_router)
app.mount("/uploads", StaticFiles(directory=uploads_dir), name="uploads")


@app.get("/health", tags=["Health"])
def healthcheck() -> dict[str, str]:
    return {"status": "ok"}
