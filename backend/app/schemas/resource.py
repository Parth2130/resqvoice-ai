from datetime import datetime
from typing import Literal, Optional
from pydantic import BaseModel, ConfigDict, Field


ResourceCategoryType = Literal[
    "Hospitals",
    "Fire Stations",
    "Police Stations",
    "Ambulance Services",
    "Emergency Shelters",
    "Disaster Relief Centres",
]

ResourceAvailabilityType = Literal["Available", "Limited", "Unavailable", "Unknown"]


class ResourceCreateRequest(BaseModel):
    name: str = Field(min_length=2, max_length=200)
    category: ResourceCategoryType
    address: str = Field(min_length=4, max_length=400)
    city: str = Field(min_length=2, max_length=100)
    state: str = Field(default="Maharashtra", max_length=100)
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    contact_phone: str = Field(min_length=3, max_length=60)
    description: Optional[str] = Field(default=None, max_length=1000)
    verification_status: Literal["Verified", "Pending Review"] = "Verified"
    availability_status: ResourceAvailabilityType = "Unknown"
    source_name: str = Field(min_length=2, max_length=200)
    source_url: Optional[str] = Field(default=None, max_length=500)
    is_demo: bool = False


class ResourceAvailabilityPatch(BaseModel):
    availability_status: ResourceAvailabilityType
    verification_status: Optional[Literal["Verified", "Pending Review"]] = None


class ResourceOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    category: str
    address: str
    city: str
    state: str
    latitude: float
    longitude: float
    contact_phone: str
    description: Optional[str] = None
    verification_status: str
    availability_status: str
    source_name: str
    source_url: Optional[str] = None
    last_verified_date: datetime
    is_demo: bool
    distance_km: Optional[float] = None
