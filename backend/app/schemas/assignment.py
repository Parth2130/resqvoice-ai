from datetime import datetime
from typing import List, Literal, Optional
from pydantic import BaseModel, ConfigDict, Field


class ResponderOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    badge_number: str
    organization: str
    unit_name: str
    specialization: str
    station_name: str
    city: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    availability_status: str
    is_verified: bool
    is_active: bool = True
    full_name: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    active_assignments_count: int = 0
    completed_assignments_count: int = 0


class ResponderAvailabilityUpdate(BaseModel):
    availability_status: Literal["Available", "Busy", "Off Duty"]


class ResponderVerifyUpdate(BaseModel):
    is_verified: bool
    note: Optional[str] = Field(default=None, max_length=500)


class ResponderActiveUpdate(BaseModel):
    is_active: bool


class AssignmentCreateRequest(BaseModel):
    incident_id: int
    responder_id: int
    admin_instructions: Optional[str] = Field(default=None, max_length=1000)
    recommended_resource_ids: Optional[List[int]] = None
    ai_recommendation_note: Optional[str] = Field(default=None, max_length=1000)


class AssignmentReassignRequest(BaseModel):
    new_responder_id: int
    admin_instructions: Optional[str] = Field(default=None, max_length=1000)
    reason: Optional[str] = Field(default=None, max_length=500)


class AssignmentStatusUpdateRequest(BaseModel):
    status: Literal[
        "Accepted",
        "Acknowledged",
        "Responding",
        "En Route",
        "On Scene",
        "Resolved",
        "Declined",
        "Cancelled",
    ]
    progress_note: Optional[str] = Field(default=None, max_length=1000)
    decline_reason: Optional[str] = Field(default=None, max_length=500)


class AssignmentDeclineRequest(BaseModel):
    decline_reason: str = Field(min_length=3, max_length=500)


class AssignmentAcceptRequest(BaseModel):
    progress_note: Optional[str] = Field(default=None, max_length=500)


class AssignmentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    assignment_code: str
    incident_id: int
    responder_id: int
    assigned_by_id: int
    status: str
    admin_instructions: Optional[str] = None
    recommended_resource_ids: Optional[List[int]] = None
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
    incident_status: Optional[str] = None
    incident_description: Optional[str] = None
    incident_address: Optional[str] = None
    incident_latitude: Optional[float] = None
    incident_longitude: Optional[float] = None
    responder_unit: Optional[str] = None
    responder_name: Optional[str] = None
    responder_organization: Optional[str] = None
