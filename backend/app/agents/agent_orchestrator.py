import time
from typing import List, Optional, Tuple
from sqlalchemy.orm import Session

from app.agents.classification_agent import run_classification_agent
from app.agents.coordination_agent import find_candidate_responders, run_coordination_agent
from app.agents.gemini_client import call_gemini_text
from app.agents.location_agent import run_location_agent
from app.agents.priority_agent import evaluate_deterministic_rules, run_priority_agent
from app.agents.reporting_agent import run_reporting_agent
from app.agents.resource_agent import run_resource_agent
from app.agents.schemas import (
    ClassificationAgentOutput,
    CoordinationAgentOutput,
    OrchestratorResult,
    PriorityAgentOutput,
    ReportingAgentOutput,
)
from app.config.settings import get_settings


SAFETY_ASSISTANT_SYSTEM_PROMPT = """You are the ResQVoice AI Safety Assistant.
Help citizens understand emergency preparedness, Before/During/After safety protocols, disaster prevention, and how to report an incident on ResQVoice AI.
Supported languages: English, Hindi, Marathi. Respond in the user's requested language.
CRITICAL SAFETY RULES:
1. You CANNOT dispatch police, ambulance, fire services, or contact 112 on the user's behalf.
2. Always remind users in immediate life-threatening peril to dial India's national emergency helpline 112 directly.
3. Ground guidance in standard disaster preparedness principles (e.g., NDMA India) without fabricating official directives or local real-time availability."""


def _build_demo_fallback_result(
    db: Session,
    description: str,
    category: str,
    reporter_severity: str,
    language: str,
    is_sos: bool,
    people_affected_reported: Optional[int],
    location_out,
    resource_out,
    elapsed_ms: int,
) -> OrchestratorResult:
    """Explicitly labeled deterministic fallback used ONLY when GEMINI_API_KEY is absent and DEMO_AI_FALLBACK_ENABLED=true.
    Never presented as genuine Gemini output.
    """
    floor_priority, rules = evaluate_deterministic_rules(
        description=description,
        category=category,
        reporter_severity=reporter_severity,
        is_sos=is_sos,
        location_valid=location_out.is_coordinate_valid,
    )
    rec_priority = floor_priority or reporter_severity
    missing = list(location_out.missing_details)
    if people_affected_reported is None:
        missing.append("Confirmed count of affected or injured people")
    if not description or len(description.strip()) < 20:
        missing.append("Additional situational details from reporter")

    summary_prefix = "[DEMO AI FALLBACK — NOT GENUINE GEMINI]"
    people_str = str(people_affected_reported) if people_affected_reported is not None else "Unknown"
    candidate_responders = find_candidate_responders(
        db=db,
        category=category,
        latitude=location_out.latitude,
        longitude=location_out.longitude,
    )

    reporting_out = ReportingAgentOutput(
        status="demo_fallback",
        language_detected=language,
        translated_english_summary=f"{summary_prefix} {category} report submitted ({language.upper()}): {description[:240]}",
        audio_transcript="[Demo fallback cannot transcribe audio without GEMINI_API_KEY]" if not description else None,
        image_observations=[],
        missing_information=missing,
        follow_up_questions=[
            "Is anyone trapped or injured at the scene?",
            "Can you confirm the nearest landmark or road access status?",
        ],
    )
    classification_out = ClassificationAgentOutput(
        status="demo_fallback",
        detected_category=category,
        concise_description=f"{summary_prefix} Deterministic categorization as {category} pending human verification.",
        people_affected=people_str,
        visible_hazards=[f"Reported {category} hazard (unverified)"],
        extracted_location_clues=location_out.resolved_address or "Unknown",
        extracted_facts={
            "mode": "deterministic_demo_fallback",
            "people_affected": people_str,
            "location_clues": location_out.resolved_address or "Unknown",
        },
    )
    priority_out = PriorityAgentOutput(
        status="demo_fallback",
        recommended_priority=rec_priority,
        reason=(
            f"{summary_prefix} Deterministic rule-based suggestion ({rec_priority}) derived from reporter severity "
            f"'{reporter_severity}' and safety keyword checks. Requires human verification."
        ),
        extracted_evidence=[f"Reporter severity: {reporter_severity}", *rules],
        missing_information=missing,
        confidence=0.45,
        deterministic_rules_triggered=rules,
    )
    coordination_out = CoordinationAgentOutput(
        status="demo_fallback",
        incident_summary=(
            f"{summary_prefix} {category} ({rec_priority} suggested priority) at "
            f"{location_out.resolved_address or 'unverified location'}. Awaiting administrator verification."
        ),
        recommended_responders=candidate_responders,
        recommended_actions=[
            "Verify incident details and callback number manually",
            "Review nearby verified resources before approving responder assignment",
        ],
        assignment_draft_note="Human administrator approval mandatory before assigning responder unit.",
        requires_human_approval=True,
    )

    return OrchestratorResult(
        overall_ai_status="demo_fallback",
        is_demo_fallback=True,
        model_name="deterministic-demo-fallback (Not Gemini)",
        processing_time_ms=elapsed_ms,
        reporting=reporting_out,
        classification=classification_out,
        priority=priority_out,
        location=location_out,
        resources=resource_out,
        coordination=coordination_out,
        raw_error="GEMINI_API_KEY not configured; ran clearly labelled deterministic Demo AI fallback.",
    )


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
    people_affected_reported: Optional[int] = None,
    image_parts: Optional[List[Tuple[bytes, str]]] = None,
    audio_part: Optional[Tuple[bytes, str]] = None,
) -> OrchestratorResult:
    settings = get_settings()
    started = time.perf_counter()

    # Agent 4 (Location) & deterministic coordinate validation
    location_out = run_location_agent(
        latitude=latitude,
        longitude=longitude,
        accuracy_meters=accuracy_meters,
        location_source=location_source,
        address_text=address_text,
    )

    # Agent 5 (Resource Finder from DB)
    resource_out = run_resource_agent(
        db=db,
        incident_category=category,
        latitude=location_out.latitude,
        longitude=location_out.longitude,
    )

    # If Gemini API key is missing and demo fallback is enabled, return clearly labelled deterministic fallback
    if not settings.is_gemini_configured and settings.DEMO_AI_FALLBACK_ENABLED:
        elapsed_ms = int((time.perf_counter() - started) * 1000)
        return _build_demo_fallback_result(
            db=db,
            description=description,
            category=category,
            reporter_severity=reporter_severity,
            language=language,
            is_sos=is_sos,
            people_affected_reported=people_affected_reported,
            location_out=location_out,
            resource_out=resource_out,
            elapsed_ms=elapsed_ms,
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
    if effective_category != category:
        resource_out = run_resource_agent(
            db=db,
            incident_category=effective_category,
            latitude=location_out.latitude,
            longitude=location_out.longitude,
        )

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

    elapsed_ms = int((time.perf_counter() - started) * 1000)
    return OrchestratorResult(
        overall_ai_status=overall,
        is_demo_fallback=False,
        model_name=settings.GEMINI_MODEL if overall == "completed" else None,
        processing_time_ms=elapsed_ms,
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
