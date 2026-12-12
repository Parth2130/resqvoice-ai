from typing import List, Optional
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.agents.gemini_client import call_gemini_structured
from app.agents.schemas import (
    ClassificationAgentOutput,
    CoordinationAgentOutput,
    LocationAgentOutput,
    PriorityAgentOutput,
    ResourceAgentOutput,
    ResponderRecommendationItem,
)
from app.database.models import Responder
from app.utils.validation import haversine_km


class _CoordinationLLM(BaseModel):
    incident_summary: str
    recommended_actions: List[str] = Field(default_factory=list)
    assignment_draft_note: str


CATEGORY_SPECIALIZATIONS = {
    "Flood": ["Flood & Water Rescue", "NDRF / Disaster Relief", "Medical / EMS"],
    "Fire": ["Fire & Rescue", "Medical / EMS"],
    "Building Collapse": ["NDRF / Disaster Relief", "Fire & Rescue", "Medical / EMS"],
    "Natural Disaster": ["NDRF / Disaster Relief", "Fire & Rescue", "Medical / EMS"],
    "Road Accident": ["Medical / EMS", "Police & Traffic", "Fire & Rescue"],
    "Medical Emergency": ["Medical / EMS", "NDRF / Disaster Relief"],
    "Missing Person": ["Police & Traffic", "NDRF / Disaster Relief", "General Response"],
    "Other Emergency": ["General Response", "Police & Traffic", "Fire & Rescue"],
}

SYSTEM_PROMPT = """You are Agent 6 (Coordination Agent) of ResQVoice AI.
Draft an operator-ready coordination brief and recommended next steps for HUMAN ADMINISTRATOR review.
Rules:
1. Never claim automatic dispatch has occurred.
2. State clearly that administrator verification and approval are required before assigning any responder.
3. Base all recommendations strictly on the verified database responder/resource options and incident facts provided."""


def find_candidate_responders(
    db: Session,
    category: str,
    latitude: Optional[float],
    longitude: Optional[float],
    limit: int = 3,
) -> List[ResponderRecommendationItem]:
    preferred_specs = CATEGORY_SPECIALIZATIONS.get(category, ["General Response"])
    responders = (
        db.query(Responder)
        .filter(Responder.is_verified.is_(True))
        .filter(Responder.availability_status == "Available")
        .all()
    )

    ranked: List[tuple[float, Responder, str]] = []
    for resp in responders:
        spec_match = resp.specialization in preferred_specs
        spec_penalty = 0 if spec_match else 25
        dist = None
        if latitude is not None and longitude is not None and resp.latitude is not None and resp.longitude is not None:
            dist = round(haversine_km(latitude, longitude, resp.latitude, resp.longitude), 2)
            score = dist + spec_penalty
        else:
            score = float(spec_penalty)
        reason = (
            f"Specialization match ({resp.specialization})"
            if spec_match
            else f"Available verified unit ({resp.specialization})"
        )
        if dist is not None:
            reason += f" • {dist} km away"
        ranked.append((score, resp, reason))

    ranked.sort(key=lambda x: x[0])
    results: List[ResponderRecommendationItem] = []
    for _, resp, reason in ranked[:limit]:
        dist = (
            round(haversine_km(latitude, longitude, resp.latitude, resp.longitude), 2)
            if latitude is not None and longitude is not None and resp.latitude is not None and resp.longitude is not None
            else None
        )
        results.append(
            ResponderRecommendationItem(
                responder_id=resp.id,
                unit_name=resp.unit_name,
                organization=resp.organization,
                specialization=resp.specialization,
                station_name=resp.station_name,
                availability_status=resp.availability_status,
                distance_km=dist,
                match_reason=reason,
            )
        )
    return results


def run_coordination_agent(
    db: Session,
    category: str,
    classification: ClassificationAgentOutput,
    priority: PriorityAgentOutput,
    location: LocationAgentOutput,
    resources: ResourceAgentOutput,
) -> CoordinationAgentOutput:
    candidate_responders = find_candidate_responders(
        db=db,
        category=category,
        latitude=location.latitude,
        longitude=location.longitude,
    )

    if classification.status != "completed" or priority.status != "completed":
        err = classification.error_message or priority.error_message
        status = classification.status if classification.status != "completed" else priority.status
        return CoordinationAgentOutput(
            status=status,
            recommended_responders=candidate_responders,
            requires_human_approval=True,
            error_message=err,
        )

    prompt = (
        f"Category: {classification.detected_category}\n"
        f"Summary: {classification.concise_description}\n"
        f"AI Priority Suggestion: {priority.recommended_priority} ({priority.reason})\n"
        f"Location Completeness: {location.completeness} | Address: {location.resolved_address or 'Unknown'}\n"
        f"Candidate Responders from DB: {[r.model_dump() for r in candidate_responders]}\n"
        f"Candidate Verified Resources from DB: {[r.model_dump() for r in resources.resources]}\n"
    )
    res = call_gemini_structured(
        contents=[prompt],
        response_schema=_CoordinationLLM,
        system_instruction=SYSTEM_PROMPT,
    )
    if not res.ok:
        return CoordinationAgentOutput(
            status=res.status,
            recommended_responders=candidate_responders,
            requires_human_approval=True,
            error_message=res.error,
        )

    data: _CoordinationLLM = res.data
    return CoordinationAgentOutput(
        status="completed",
        incident_summary=data.incident_summary,
        recommended_responders=candidate_responders,
        recommended_actions=data.recommended_actions,
        assignment_draft_note=data.assignment_draft_note,
        requires_human_approval=True,
    )
