import math
import re
from typing import Dict, List, Optional, Set, Tuple

ALLOWED_CATEGORIES: List[str] = [
    "Fire",
    "Flood",
    "Road Accident",
    "Medical Emergency",
    "Building Collapse",
    "Natural Disaster",
    "Missing Person",
    "Other Emergency",
]

ALLOWED_SEVERITIES: List[str] = ["Critical", "High", "Medium", "Low"]
ALLOWED_PRIORITIES: List[str] = ["Critical", "High", "Medium", "Low", "Unassessed"]
ALLOWED_LANGUAGES: List[str] = ["en", "hi", "mr"]
ALLOWED_ROLES: List[str] = ["CITIZEN", "ADMIN", "RESPONDER"]

ALLOWED_INCIDENT_STATUSES: List[str] = [
    "SUBMITTED",
    "PENDING_AI_ANALYSIS",
    "PENDING_VERIFICATION",
    "VERIFIED",
    "ASSIGNED",
    "ACCEPTED",
    "RESPONDING",
    "ON_SCENE",
    "RESOLVED",
    "CLOSED",
    "REJECTED",
    "NEEDS_CLARIFICATION",
    "ASSIGNMENT_DECLINED",
    "CANCELLED",
]

VALID_STATUS_TRANSITIONS: Dict[str, Set[str]] = {
    "SUBMITTED": {"PENDING_AI_ANALYSIS", "PENDING_VERIFICATION", "CANCELLED"},
    "PENDING_AI_ANALYSIS": {"PENDING_VERIFICATION", "CANCELLED"},
    "PENDING_VERIFICATION": {"VERIFIED", "REJECTED", "NEEDS_CLARIFICATION", "CANCELLED"},
    "NEEDS_CLARIFICATION": {"PENDING_VERIFICATION", "VERIFIED", "REJECTED", "CANCELLED"},
    "VERIFIED": {"ASSIGNED", "REJECTED", "CANCELLED"},
    "ASSIGNED": {"ACCEPTED", "ASSIGNMENT_DECLINED", "ASSIGNED", "CANCELLED"},
    "ASSIGNMENT_DECLINED": {"ASSIGNED", "VERIFIED", "CANCELLED"},
    "ACCEPTED": {"RESPONDING", "ASSIGNMENT_DECLINED", "ASSIGNED"},
    "RESPONDING": {"ON_SCENE", "RESOLVED", "ASSIGNED"},
    "ON_SCENE": {"RESOLVED", "RESPONDING"},
    "RESOLVED": {"CLOSED"},
    "CLOSED": set(),
    "REJECTED": set(),
    "CANCELLED": set(),
}

ALLOWED_RESOURCE_CATEGORIES: List[str] = [
    "Hospitals",
    "Fire Stations",
    "Police Stations",
    "Ambulance Services",
    "Emergency Shelters",
    "Disaster Relief Centres",
]

ALLOWED_RESOURCE_AVAILABILITY: List[str] = [
    "Available",
    "Limited",
    "Unavailable",
    "Unknown",
]

ALLOWED_IMAGE_MIME = {"image/jpeg", "image/png", "image/webp"}
ALLOWED_AUDIO_MIME = {
    "audio/webm",
    "audio/ogg",
    "audio/wav",
    "audio/x-wav",
    "audio/mpeg",
    "audio/mp3",
    "audio/mp4",
    "audio/m4a",
}


def is_valid_transition(old_status: str, new_status: str) -> bool:
    if old_status == new_status:
        return True
    return new_status in VALID_STATUS_TRANSITIONS.get(old_status, set())


def validate_coordinates(
    latitude: Optional[float], longitude: Optional[float]
) -> Tuple[bool, Optional[str]]:
    if latitude is None and longitude is None:
        return False, "No GPS or manual coordinates provided."
    if latitude is None or longitude is None:
        return False, "Both latitude and longitude must be provided together."
    if not (-90.0 <= latitude <= 90.0):
        return False, "Latitude must be between -90 and 90."
    if not (-180.0 <= longitude <= 180.0):
        return False, "Longitude must be between -180 and 180."
    if latitude == 0.0 and longitude == 0.0:
        return False, "Coordinates (0, 0) appear uninitialized."
    return True, None


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371.0
    p1 = math.radians(lat1)
    p2 = math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def sanitize_filename(name: str) -> str:
    cleaned = re.sub(r"[^a-zA-Z0-9._-]", "_", name.strip())
    return cleaned[:120] or "upload_file"
