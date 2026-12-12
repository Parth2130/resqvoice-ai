from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config.settings import get_settings
from app.database.connection import Base, check_database_health, engine
from app.middleware.authentication import init_firebase_admin
from app.routes import (
    admin,
    ai,
    analytics,
    assignments,
    auth,
    contact,
    incidents,
    notifications,
    resources,
    responder_portal,
    responders,
)
from app.utils.logging import setup_logging


settings = get_settings()
setup_logging(settings.DEBUG)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Path(settings.UPLOAD_DIR).mkdir(parents=True, exist_ok=True)
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title="ResQVoice AI API",
    description="Multilingual AI-assisted emergency reporting and human-supervised response coordination platform.",
    version="2.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_origin_regex=settings.ALLOWED_ORIGIN_REGEX.strip() or None,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(incidents.router)
app.include_router(ai.router)
app.include_router(admin.router)
app.include_router(responder_portal.router)
app.include_router(resources.router)
app.include_router(responders.router)
app.include_router(assignments.router)
app.include_router(analytics.router)
app.include_router(notifications.router)
app.include_router(contact.router)


@app.get("/api/health")
def health_check():
    db_health = check_database_health()
    firebase_ready = init_firebase_admin()
    return {
        "app": settings.APP_NAME,
        "tagline": settings.APP_TAGLINE,
        "environment": settings.ENVIRONMENT,
        "database": db_health,
        "integrations": {
            "gemini_ai": {
                "configured": settings.is_gemini_configured,
                "demo_fallback_enabled": settings.DEMO_AI_FALLBACK_ENABLED,
                "status": "ACTIVE"
                if settings.is_gemini_configured
                else ("DEMO_FALLBACK" if settings.DEMO_AI_FALLBACK_ENABLED else "NOT_CONFIGURED"),
                "model": settings.GEMINI_MODEL if settings.is_gemini_configured else None,
            },
            "location_intelligence": {
                "configured": True,
                "status": "ACTIVE",
                "reverse_geocoding": settings.ENABLE_NOMINATIM_GEOCODING,
            },
            "resource_finder": {
                "configured": db_health["connected"],
                "status": "ACTIVE" if db_health["connected"] else "DEGRADED",
            },
            "incident_coordination": {
                "configured": db_health["connected"],
                "status": "ACTIVE" if db_health["connected"] else "DEGRADED",
            },
            "realtime_monitoring": {
                "configured": True,
                "status": "ACTIVE",
                "transport": "FastAPI WebSockets",
            },
            "firebase_auth": {
                "configured": firebase_ready,
                "status": "ACTIVE"
                if firebase_ready
                else ("DEV_LOCAL_AUTH" if settings.dev_local_auth_enabled else "NOT_CONFIGURED"),
            },
            "supabase_storage": {
                "configured": settings.is_supabase_storage_configured,
                "status": "ACTIVE" if settings.is_supabase_storage_configured else "LOCAL_PRIVATE_STORAGE",
            },
        },
    }
