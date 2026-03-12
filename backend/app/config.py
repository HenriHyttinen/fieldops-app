from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "FieldOps API"
    app_version: str = "0.2.0"
    secret_key: str = "change-me-in-production"
    access_token_expire_minutes: int = 60
    # PostgreSQL URL example:
    # postgresql+psycopg://fieldops:fieldops@localhost:5432/fieldops
    database_url: str = "sqlite:///./fieldops.db"
    allowed_origins: str = "*"
    uploads_dir: str = "./uploads"
    observation_webhook_url: str = ""
    observation_webhook_timeout_seconds: float = 3.0

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")


settings = Settings()
