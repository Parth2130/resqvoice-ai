from typing import List, Optional
from sqlalchemy.orm import Session

from app.agents.schemas import ResourceAgentOutput, ResourceRecommendationItem
from app.database.models import Resource
from app.utils.validation import haversine_km


CATEGORY_TO_RESOURCE_TYPES = {
    "Flood / Flash Flooding": ["Rescue Team", "Relief Centre", "Shelter", "Hospital", "Ambulance"],
    "Fire / Wildfire": ["Fire Station", "Ambulance", "Hospital", "Police Station"],
    "Earthquake / Building Collapse": ["Rescue Team", "Hospital", "Ambulance", "Fire Station", "Relief Centre"],
    "Landslide / Rockfall": ["Rescue Team", "Ambulance", "Hospital", "Police Station", "Shelter"],
    "Cyclone / High Gale": ["Shelter", "Relief Centre", "Rescue Team", "Hospital", "Fire Station"],
    "Severe Road Accident": ["Ambulance", "Hospital", "Police Station", "Fire Station"],
    "Mass Medical Emergency": ["Ambulance", "Hospital", "Relief Centre"],
    "Other Disaster Distress": ["Police Station", "Hospital", "Ambulance", "Fire Station", "Relief Centre"],
}


def run_resource_agent(
    db: Session,
    incident_category: str,
    latitude: Optional[float],
    longitude: Optional[float],
    limit: int = 5,
) -> ResourceAgentOutput:
    preferred_types = CATEGORY_TO_RESOURCE_TYPES.get(
        incident_category,
        ["Hospital", "Ambulance", "Fire Station", "Police Station"],
    )

    records = (
        db.query(Resource)
        .filter(Resource.verification_status == "Verified")
        .filter(Resource.category.in_(preferred_types))
        .all()
    )

    scored: List[tuple[float, Resource]] = []
    for res in records:
        type_rank = preferred_types.index(res.category) if res.category in preferred_types else 99
        if latitude is not None and longitude is not None:
            dist = haversine_km(latitude, longitude, res.latitude, res.longitude)
            score = dist + (type_rank * 0.5)
        else:
            dist = None
            score = float(type_rank)
        scored.append((score, res))

    scored.sort(key=lambda item: item[0])
    items: List[ResourceRecommendationItem] = []
    for _, res in scored[:limit]:
        dist_km = (
            round(haversine_km(latitude, longitude, res.latitude, res.longitude), 2)
            if latitude is not None and longitude is not None
            else None
        )
        items.append(
            ResourceRecommendationItem(
                id=res.id,
                name=res.name,
                category=res.category,
                address=res.address,
                contact_phone=res.contact_phone,
                distance_km=dist_km,
                verification_status=res.verification_status,
                source_name=res.source_name,
                last_verified_date=res.last_verified_date.isoformat(),
            )
        )

    return ResourceAgentOutput(
        matched_categories=preferred_types,
        resources=items,
    )
