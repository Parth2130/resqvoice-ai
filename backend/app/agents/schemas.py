from typing import Any, List, Literal, Optional
from pydantic import BaseModel, Field


PriorityLevel = Literal["Critical", "High", "Medium", "Low", "Unassessed"]
AgentStatusType = Literal["completed", "demo_fallback", "unavailable", "error"]


class ReportingAgentOutput(BaseModel):
    status: AgentStatusType
    language_detected: str = "en"
    translated_english_summary: Optional[str] = None
    audio_transcript: Optional[str] = None
    image_observations: List[str] = Field(default_factory=list)
    missing_information: List[str] = Field(default_factory=list)
    follow_up_questions: List[str] = Field(default_factory=list)
    error_message: Optional[str] = None


class ClassificationAgentOutput(BaseModel):
    status: AgentStatusType
    detected_category: Optional[str] = None
    concise_description: Optional[str] = None
    people_affected: Optional[str] = None
    visible_hazards: List[str] = Field(default_factory=list)
    extracted_location_clues: Optional[str] = None
    extracted_facts: dict[str, Any] = Field(default_factory=dict)
    error_message: Optional[str] = None


class PriorityAgentOutput(BaseModel):
    status: AgentStatusType
    recommended_priority: Optional[PriorityLevel] = None
    reason: Optional[str] = None
    extracted_evidence: List[str] = Field(default_factory=list)
    missing_information: List[str] = Field(default_factory=list)
    confidence: Optional[float] = Field(default=None, ge=0.0, le=1.0)
    deterministic_rules_triggered: List[str] = Field(default_factory=list)
    disclaimer: str = (
        "AI priority is an assistive recommendation only and NOT a final emergency triage decision. "
        "Human administrator verification is mandatory."
    )
    error_message: Optional[str] = None


class LocationAgentOutput(BaseModel):
    is_coordinate_valid: bool
    completeness: Literal["Complete", "Partial", "Missing"]
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    accuracy_meters: Optional[float] = None
    location_source: str = "unknown"
    resolved_address: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    country: Optional[str] = None
    missing_details: List[str] = Field(default_factory=list)
    geocoding_status: str = "skipped"


class ResourceRecommendationItem(BaseModel):
    id: int
    name: str
    category: str
    address: str
    contact_phone: str
    distance_km: Optional[float] = None
    verification_status: str
    availability_status: str = "Unknown"
    source_name: str
    last_verified_date: str


class ResourceAgentOutput(BaseModel):
    matched_categories: List[str] = Field(default_factory=list)
    resources: List[ResourceRecommendationItem] = Field(default_factory=list)
    note: str = (
        "Resources come from verified database records; operational availability is only shown when explicitly verified."
    )


class ResponderRecommendationItem(BaseModel):
    responder_id: int
    unit_name: str
    organization: str = "Municipal Emergency Services"
    specialization: str
    station_name: str
    availability_status: str
    distance_km: Optional[float] = None
    match_reason: str


class CoordinationAgentOutput(BaseModel):
    status: AgentStatusType
    incident_summary: Optional[str] = None
    recommended_responders: List[ResponderRecommendationItem] = Field(default_factory=list)
    recommended_actions: List[str] = Field(default_factory=list)
    assignment_draft_note: Optional[str] = None
    requires_human_approval: bool = True
    error_message: Optional[str] = None


class OrchestratorResult(BaseModel):
    overall_ai_status: AgentStatusType
    is_demo_fallback: bool = False
    model_name: Optional[str] = None
    processing_time_ms: Optional[int] = None
    reporting: ReportingAgentOutput
    classification: ClassificationAgentOutput
    priority: PriorityAgentOutput
    location: LocationAgentOutput
    resources: ResourceAgentOutput
    coordination: CoordinationAgentOutput
    raw_error: Optional[str] = None
