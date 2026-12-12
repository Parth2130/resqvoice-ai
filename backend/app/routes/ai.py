from typing import List, Literal
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session, joinedload

from app.agents.agent_orchestrator import run_incident_pipeline, run_safety_assistant_chat
from app.config.settings import get_settings
from app.database.connection import get_db
from app.database.models import Incident, User
from app.middleware.authentication import get_current_user
from app.middleware.authorization import record_audit_log, require_roles
from app.schemas.incident import AIAnalysisOut
from app.services.incident_service import apply_orchestrator_to_db


router = APIRouter(prefix="/api/ai", tags=["AI Assistant & Agents"])


class ChatHistoryItem(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(max_length=2000)


class AIChatRequest(BaseModel):
    message: str = Field(min_length=2, max_length=2000)
    language: Literal["en", "hi", "mr"] = "en"
    history: List[ChatHistoryItem] = Field(default_factory=list)


@router.get("/status")
def ai_status():
    settings = get_settings()
    configured = settings.is_gemini_configured
    mode = "gemini_live" if configured else ("demo_fallback" if settings.DEMO_AI_FALLBACK_ENABLED else "unavailable")
    return {
        "gemini_configured": configured,
        "mode": mode,
        "demo_fallback_enabled": settings.DEMO_AI_FALLBACK_ENABLED,
        "model": settings.GEMINI_MODEL if configured else None,
        "agents": [
            {"id": "reporting", "name": "Reporting Agent", "status": "active" if configured else mode},
            {"id": "classification", "name": "Classification Agent", "status": "active" if configured else mode},
            {"id": "priority", "name": "Priority Assistant", "status": "active" if configured else mode},
            {"id": "location", "name": "Location Agent", "status": "active"},
            {"id": "resource", "name": "Resource Agent", "status": "active"},
            {"id": "coordination", "name": "Coordination Agent", "status": "active" if configured else mode},
        ],
    }


@router.post("/analyze/{incident_id}", response_model=AIAnalysisOut)
def analyze_incident_endpoint(
    incident_id: int,
    request: Request,
    admin_user: User = Depends(require_roles("ADMIN")),
    db: Session = Depends(get_db),
):
    incident = (
        db.query(Incident)
        .options(joinedload(Incident.location), joinedload(Incident.ai_analysis))
        .filter(Incident.id == incident_id)
        .first()
    )
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found.")

    orch = run_incident_pipeline(
        db=db,
        description=incident.description,
        category=incident.category,
        reporter_severity=incident.reporter_severity,
        language=incident.language,
        is_sos=incident.is_sos,
        latitude=incident.location.latitude if incident.location else None,
        longitude=incident.location.longitude if incident.location else None,
        accuracy_meters=incident.location.accuracy_meters if incident.location else None,
        location_source=incident.location.location_source if incident.location else "unknown",
        address_text=incident.location.address_text if incident.location else None,
        people_affected_reported=incident.people_affected_reported,
    )
    ai_row = apply_orchestrator_to_db(db, incident, orch)
    record_audit_log(
        db=db,
        actor=admin_user,
        action="AI_PIPELINE_EXECUTED",
        target_type="incident",
        target_id=incident.incident_code,
        details={"ai_status": orch.overall_ai_status, "is_demo_fallback": orch.is_demo_fallback},
        request=request,
    )
    db.commit()
    db.refresh(ai_row)
    return AIAnalysisOut.model_validate(ai_row)


@router.get("/analysis/{incident_id}", response_model=AIAnalysisOut)
def get_incident_ai_analysis(
    incident_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    incident = (
        db.query(Incident)
        .options(joinedload(Incident.ai_analysis), joinedload(Incident.assignments))
        .filter(Incident.id == incident_id)
        .first()
    )
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found.")

    is_assigned_responder = current_user.role == "RESPONDER" and any(
        a.responder and a.responder.user_id == current_user.id for a in incident.assignments
    )
    if current_user.role != "ADMIN" and current_user.id != incident.reporter_id and not is_assigned_responder:
        raise HTTPException(status_code=403, detail="Not authorized to view AI analysis for this incident.")
    if not incident.ai_analysis:
        raise HTTPException(status_code=404, detail="No AI analysis record found for this incident.")
    return AIAnalysisOut.model_validate(incident.ai_analysis)


@router.post("/chat")
def safety_chat(payload: AIChatRequest):
    result = run_safety_assistant_chat(
        message=payload.message,
        language=payload.language,
        history=[h.model_dump() for h in payload.history],
    )
    return {
        **result,
        "safety_notice": (
            "ResQVoice AI Safety Assistant provides preparedness guidance only and cannot contact emergency services. "
            "In immediate danger, call 112 (India) directly."
        ),
    }
