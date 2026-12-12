from datetime import datetime
from typing import Any, List, Literal, Optional
from pydantic import BaseModel, ConfigDict, Field


SeverityType = Literal["Critical", "High", "Medium", "Low"]
LanguageType = Literal["en", "hi", "mr"]


class IncidentLocationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    latitude: Optional[float] = None
    longitude: Optional[float] = None
    accuracy_meters: Optional[float] = None
    location_source: str
    address_text: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    country: Optional[str] = None
    is_coordinate_valid: bool


class IncidentMediaOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    media_type: str
    file_name: str
    mime_type: str
    file_size_bytes: int
    storage_provider: str
    transcript: Optional[str] = None
    created_at: datetime


class AIAnalysisOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    status: str
    model_name: Optional[str] = None
    summary: Optional[str] = None
    detected_category: Optional[str] = None
    extracted_facts: Optional[dict[str, Any]] = None
    visible_hazards: Optional[List[str]] = None
    people_affected: Optional[str] = None
    missing_information: Optional[List[str]] = None
    recommended_priority: Optional[str] = None
    priority_reason: Optional[str] = None
    confidence: Optional[float] = None
    deterministic_rules_triggered: Optional[List[str]] = None
    location_assessment: Optional[dict[str, Any]] = None
    recommended_resources: Optional[List[dict[str, Any]]] = None
    coordination_brief: Optional[dict[str, Any]] = None
    raw_error: Optional[str] = None
    created_at: Optional[datetime] = None


class StatusHistoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    old_status: Optional[str] = None
    new_status: str
    note: Optional[str] = None
    created_at: datetime


class IncidentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    incident_code: str
    reporter_id: int
    is_sos: bool
    is_demo: bool
    title: str
    category: str
    description: str
    language: str
    input_mode: str
    reporter_severity: str
    ai_recommended_priority: Optional[str] = None
    approved_priority: Optional[str] = None
    status: str
    rejection_reason: Optional[str] = None
    admin_notes: Optional[str] = None
    duplicate_of_id: Optional[int] = None
    duplicate_score: Optional[float] = None
    verified_at: Optional[datetime] = None
    resolved_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime
    location: Optional[IncidentLocationOut] = None
    media: List[IncidentMediaOut] = []
    ai_analysis: Optional[AIAnalysisOut] = None
    status_history: List[StatusHistoryOut] = []
    # Sensitive fields included conditionally by serializer
    contact_phone: Optional[str] = None
    reporter_name: Optional[str] = None


class PublicIncidentMapItem(BaseModel):
    id: int
    incident_code: str
    is_sos: bool
    is_demo: bool
    title: str
    category: str
    reporter_severity: str
    ai_recommended_priority: Optional[str] = None
    approved_priority: Optional[str] = None
    status: str
    latitude: float
    longitude: float
    city: Optional[str] = None
    address_text: Optional[str] = None
    created_at: datetime


class SOSCreateRequest(BaseModel):
    message: Optional[str] = Field(
        default="Emergency SOS distress alert triggered by citizen.",
        max_length=1000,
    )
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    accuracy_meters: Optional[float] = None
    address_text: Optional[str] = Field(default=None, max_length=400)
    contact_phone: Optional[str] = Field(default=None, max_length=30)
    language: LanguageType = "en"
    confirmed: bool = True


class AdminIncidentReviewRequest(BaseModel):
    action: Literal["verify", "reject", "request_info", "update_priority", "add_note"]
    approved_priority: Optional[SeverityType] = None
    rejection_reason: Optional[str] = Field(default=None, max_length=500)
    admin_notes: Optional[str] = Field(default=None, max_length=1000)
    info_request_message: Optional[str] = Field(default=None, max_length=500)
