from functools import lru_cache
import os
from pathlib import Path
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


BASE_DIR = Path(__file__).resolve().parents[2]
IS_VERCEL = bool(os.environ.get("VERCEL"))
DEFAULT_SQLITE_PATH = "/tmp/resqvoice_dev.db" if IS_VERCEL else (BASE_DIR / "resqvoice_dev.db").as_posix()
DEFAULT_UPLOAD_DIR = "/tmp/resqvoice_uploads" if IS_VERCEL else str(BASE_DIR / "uploads")


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(BASE_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    APP_NAME: str = "ResQVoice AI"
    APP_TAGLINE: str = "Detect Faster. Respond Smarter. Save Lives."
    ENVIRONMENT: str = "development"
    DEBUG: bool = True
    SECRET_KEY: str = "dev-insecure-change-me-in-production-min-32-chars"
    ALLOWED_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"
    ALLOWED_ORIGIN_REGEX: str = ""

    # Database
    DATABASE_URL: str = f"sqlite:///{DEFAULT_SQLITE_PATH}"
    SUPABASE_URL: str = ""
    SUPABASE_ANON_KEY: str = ""
    SUPABASE_SERVICE_ROLE_KEY: str = ""
    SUPABASE_STORAGE_BUCKET: str = "incident-media"

    # Gemini AI (Use Gemini 4 Hydrogen - never use deprecated 2.5/2.0/1.5 models)
    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-4-hydrogen"
    GEMINI_TIMEOUT_SECONDS: int = 25
    DEMO_AI_FALLBACK_ENABLED: bool = True

    # Firebase Auth & FCM
    FIREBASE_PROJECT_ID: str = ""
    FIREBASE_CREDENTIALS_PATH: str = ""
    FIREBASE_CREDENTIALS_JSON: str = ""

    # Local dev auth fallback (ONLY allowed in non-production when explicitly true)
    ALLOW_DEV_LOCAL_AUTH: bool = True

    # Location & Geocoding
    ENABLE_NOMINATIM_GEOCODING: bool = True
    GEOCODING_USER_AGENT: str = "ResQVoiceAI/1.0"

    # Media Upload Limits
    MAX_UPLOAD_FILES: int = 4
    MAX_IMAGE_SIZE_MB: int = 5
    MAX_AUDIO_SIZE_MB: int = 15
    UPLOAD_DIR: str = DEFAULT_UPLOAD_DIR

    # Rate limits (requests per window)
    SOS_RATE_LIMIT_SECONDS: int = 60
    REPORT_RATE_LIMIT_PER_MIN: int = 10

    @property
    def cors_origins(self) -> List[str]:
        return [o.strip() for o in self.ALLOWED_ORIGINS.split(",") if o.strip()]

    @property
    def sqlalchemy_database_url(self) -> str:
        url = (self.DATABASE_URL or "").strip()
        if url.startswith("postgres://"):
            return "postgresql+psycopg://" + url[len("postgres://"):]
        if url.startswith("postgresql://") and not url.startswith("postgresql+"):
            return "postgresql+psycopg://" + url[len("postgresql://"):]
        return url

    @property
    def is_postgres(self) -> bool:
        return self.sqlalchemy_database_url.startswith("postgresql")

    @property
    def is_gemini_configured(self) -> bool:
        return bool(self.GEMINI_API_KEY and self.GEMINI_API_KEY.strip())

    @property
    def is_firebase_configured(self) -> bool:
        return bool(
            self.FIREBASE_CREDENTIALS_PATH.strip()
            or self.FIREBASE_CREDENTIALS_JSON.strip()
        )

    @property
    def is_supabase_storage_configured(self) -> bool:
        return bool(
            self.SUPABASE_URL.strip() and self.SUPABASE_SERVICE_ROLE_KEY.strip()
        )

    @property
    def dev_local_auth_enabled(self) -> bool:
        return self.ENVIRONMENT.lower() != "production" and self.ALLOW_DEV_LOCAL_AUTH


@lru_cache
def get_settings() -> Settings:
    return Settings()
