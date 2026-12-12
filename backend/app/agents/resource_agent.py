from typing import List, Optional
from sqlalchemy.orm import Session

from app.agents.schemas import ResourceAgentOutput, ResourceRecommendationItem
from app.database.models import Resource
from app.utils.validation import haversine_km


CATEGORY_TO_RESOURCE_TYPES = {
    "Flood": ["Disaster Relief Centres", "Emergency Shelters", "Hospitals", "Ambulance Services", "Fire Stations"],
    "Fire": ["Fire Stations", "Ambulance Services", "Hospitals", "Police Stations"],
    "Building Collapse": ["Fire Stations", "Hospitals", "Ambulance Services", "Disaster Relief Centres", "Police Stations"],
    "Natural Disaster": ["Disaster Relief Centres", "Emergency Shelters", "Hospitals", "Fire Stations", "Police Stations"],
    "Road Accident": ["Ambulance Services", "Hospitals", "Police Stations", "Fire Stations"],
    "Medical Emergency": ["Ambulance Services", "Hospitals", "Disaster Relief Centres"],
    "Missing Person": ["Police Stations", "Disaster Relief Centres", "Emergency Shelters"],
    "Other Emergency": ["Police Stations", "Hospitals", "Ambulance Services", "Fire Stations", "Disaster Relief Centres"],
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
        ["Hospitals", "Ambulance Services", "Fire Stations", "Police Stations"],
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
                availability_status=res.availability_status,
                source_name=res.source_name,
                last_verified_date=res.last_verified_date.isoformat(),
            )
        )

    return ResourceAgentOutput(
        matched_categories=preferred_types,
        resources=items,
    )
