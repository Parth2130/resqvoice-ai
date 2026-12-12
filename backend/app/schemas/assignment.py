from datetime import datetime
from typing import Literal, Optional
from pydantic import BaseModel, ConfigDict, Field


class ResponderOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    badge_number: str
    unit_name: str
    specialization: str
    station_name: str
    city: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    availability_status: str
    is_verified: bool
    full_name: Optional[str] = None
    phone: Optional[str] = None


class ResponderAvailabilityUpdate(BaseModel):
    availability_status: Literal["Available", "Busy", "Off Duty"]


class AssignmentCreateRequest(BaseModel):
    incident_id: int
    responder_id: int
    admin_instructions: Optional[str] = Field(default=None, max_length=1000)
    ai_recommendation_note: Optional[str] = Field(default=None, max_length=1000)


class AssignmentStatusUpdateRequest(BaseModel):
    status: Literal[
        "Accepted",
        "Acknowledged",
        "En Route",
        "On Scene",
        "Resolved",
        "Declined",
    ]
    progress_note: Optional[str] = Field(default=None, max_length=1000)
    decline_reason: Optional[str] = Field(default=None, max_length=500)


class AssignmentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    incident_id: int
    responder_id: int
    assigned_by_id: int
    status: str
    admin_instructions: Optional[str] = None
    ai_recommendation_note: Optional[str] = None
    decline_reason: Optional[str] = None
    progress_note: Optional[str] = None
    assigned_at: datetime
    accepted_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    updated_at: datetime
    incident_code: Optional[str] = None
    incident_title: Optional[str] = None
    incident_category: Optional[str] = None
    incident_priority: Optional[str] = None
    incident_description: Optional[str] = None
    incident_address: Optional[str] = None
    incident_latitude: Optional[float] = None
    incident_longitude: Optional[float] = None
    responder_unit: Optional[str] = None
    responder_name: Optional[str] = None
