from typing import List, Optional, Tuple
from sqlalchemy.orm import Session

from app.agents.classification_agent import run_classification_agent
from app.agents.coordination_agent import run_coordination_agent
from app.agents.gemini_client import call_gemini_text
from app.agents.location_agent import run_location_agent
from app.agents.priority_agent import run_priority_agent
from app.agents.reporting_agent import run_reporting_agent
from app.agents.resource_agent import run_resource_agent
from app.agents.schemas import OrchestratorResult
from app.config.settings import get_settings


SAFETY_ASSISTANT_SYSTEM_PROMPT = """You are the ResQVoice AI Safety Assistant.
Help citizens understand emergency preparedness, Before/During/After safety protocols, disaster prevention, and how to report an incident on ResQVoice AI.
Supported languages: English, Hindi, Marathi. Respond in the user's requested language.
CRITICAL SAFETY RULES:
1. You CANNOT dispatch police, ambulance, fire services, or contact 112 on the user's behalf.
2. Always remind users in immediate life-threatening peril to dial India's national emergency helpline 112 directly.
3. Ground guidance in standard disaster preparedness principles (e.g., NDMA India) without fabricating official directives or local real-time availability."""


def run_incident_pipeline(
    db: Session,
    description: str,
    category: str,
    reporter_severity: str,
    language: str,
    is_sos: bool,
    latitude: Optional[float],
    longitude: Optional[float],
    accuracy_meters: Optional[float],
    location_source: str,
    address_text: Optional[str],
    image_parts: Optional[List[Tuple[bytes, str]]] = None,
    audio_part: Optional[Tuple[bytes, str]] = None,
) -> OrchestratorResult:
    settings = get_settings()

    # Agent 4 (Location) & deterministic coordinate validation
    location_out = run_location_agent(
        latitude=latitude,
        longitude=longitude,
        accuracy_meters=accuracy_meters,
        location_source=location_source,
        address_text=address_text,
    )

    # Agent 1 (Reporting)
    reporting_out = run_reporting_agent(
        description=description,
        language=language,
        category_hint=category,
        image_parts=image_parts,
        audio_part=audio_part,
    )

    # Agent 2 (Classification)
    classification_out = run_classification_agent(
        description=description,
        category_hint=category,
        reporting_output=reporting_out,
    )

    effective_category = classification_out.detected_category or category

    # Agent 3 (Priority)
    priority_out = run_priority_agent(
        description=description,
        category=effective_category,
        reporter_severity=reporter_severity,
        is_sos=is_sos,
        location_valid=location_out.is_coordinate_valid,
        reporting_output=reporting_out,
        classification_output=classification_out,
    )

    # Agent 5 (Resource Finder from DB)
    resource_out = run_resource_agent(
        db=db,
        incident_category=effective_category,
        latitude=location_out.latitude,
        longitude=location_out.longitude,
    )

    # Agent 6 (Coordination)
    coordination_out = run_coordination_agent(
        db=db,
        category=effective_category,
        classification=classification_out,
        priority=priority_out,
        location=location_out,
        resources=resource_out,
    )

    statuses = {
        reporting_out.status,
        classification_out.status,
        priority_out.status,
        coordination_out.status,
    }
    if statuses == {"completed"}:
        overall = "completed"
        raw_error = None
    elif "unavailable" in statuses and "error" not in statuses:
        overall = "unavailable"
        raw_error = reporting_out.error_message or "Gemini API key is not configured."
    else:
        overall = "error"
        raw_error = (
            reporting_out.error_message
            or classification_out.error_message
            or priority_out.error_message
            or coordination_out.error_message
        )

    return OrchestratorResult(
        overall_ai_status=overall,
        model_name=settings.GEMINI_MODEL if overall == "completed" else None,
        reporting=reporting_out,
        classification=classification_out,
        priority=priority_out,
        location=location_out,
        resources=resource_out,
        coordination=coordination_out,
        raw_error=raw_error,
    )


def run_safety_assistant_chat(
    message: str,
    language: str = "en",
    history: Optional[List[dict]] = None,
) -> dict:
    lang_label = {"en": "English", "hi": "Hindi", "mr": "Marathi"}.get(language, "English")
    history_lines = []
    for item in (history or [])[-8:]:
        role = item.get("role", "user")
        content = item.get("content", "")
        if content:
            history_lines.append(f"{role.upper()}: {content}")

    prompt = (
        f"Preferred response language: {lang_label}\n"
        + ("Conversation context:\n" + "\n".join(history_lines) + "\n\n" if history_lines else "")
        + f"Current user question: {message}"
    )

    res = call_gemini_text(
        contents=[prompt],
        system_instruction=SAFETY_ASSISTANT_SYSTEM_PROMPT,
        temperature=0.3,
    )
    if not res.ok:
        return {
            "status": res.status,
            "reply": None,
            "model_name": res.model_name,
            "error": res.error,
        }
    return {
        "status": "completed",
        "reply": res.text,
        "model_name": res.model_name,
        "error": None,
    }
