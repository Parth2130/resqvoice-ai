import math
import re
from typing import Optional, Tuple

ALLOWED_CATEGORIES = [
    "Flood / Flash Flooding",
    "Fire / Wildfire",
    "Earthquake / Building Collapse",
    "Landslide / Rockfall",
    "Cyclone / High Gale",
    "Severe Road Accident",
    "Mass Medical Emergency",
    "Other Disaster Distress",
]

ALLOWED_SEVERITIES = ["Critical", "High", "Medium", "Low"]
ALLOWED_LANGUAGES = ["en", "hi", "mr"]
ALLOWED_ROLES = ["CITIZEN", "ADMIN", "RESPONDER"]
ALLOWED_INCIDENT_STATUSES = [
    "Pending Verification",
    "Needs Info",
    "Verified",
    "Assigned",
    "En Route",
    "On Scene",
    "Resolved",
    "Rejected",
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
