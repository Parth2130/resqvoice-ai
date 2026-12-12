from typing import List, Optional
from fastapi import APIRouter, Depends, Query, Request, status
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.database.models import Resource, User
from app.middleware.authorization import record_audit_log, require_roles
from app.schemas.resource import ResourceCreateRequest, ResourceOut
from app.utils.validation import haversine_km


router = APIRouter(prefix="/api/resources", tags=["Emergency Resources"])


@router.get("", response_model=List[ResourceOut])
def list_resources(
    search: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    city: Optional[str] = Query(None),
    lat: Optional[float] = Query(None),
    lon: Optional[float] = Query(None),
    db: Session = Depends(get_db),
):
    q = db.query(Resource)
    if category and category != "All":
        q = q.filter(Resource.category == category)
    if city:
        q = q.filter(Resource.city.ilike(f"%{city.strip()}%"))
    if search:
        like = f"%{search.strip()}%"
        q = q.filter(
            or_(
                Resource.name.ilike(like),
                Resource.address.ilike(like),
                Resource.description.ilike(like),
                Resource.city.ilike(like),
            )
        )

    rows = q.order_by(Resource.name.asc()).all()
    results: List[ResourceOut] = []
    for row in rows:
        item = ResourceOut.model_validate(row)
        if lat is not None and lon is not None:
            item.distance_km = round(haversine_km(lat, lon, row.latitude, row.longitude), 2)
        results.append(item)

    if lat is not None and lon is not None:
        results.sort(key=lambda r: r.distance_km if r.distance_km is not None else 99999.0)

    return results


@router.post("", response_model=ResourceOut, status_code=status.HTTP_201_CREATED)
def create_resource(
    payload: ResourceCreateRequest,
    request: Request,
    admin_user: User = Depends(require_roles("ADMIN")),
    db: Session = Depends(get_db),
):
    res = Resource(**payload.model_dump())
    db.add(res)
    db.flush()

    record_audit_log(
        db=db,
        actor=admin_user,
        action="RESOURCE_CREATED",
        target_type="resource",
        target_id=str(res.id),
        details={"name": res.name, "category": res.category, "source": res.source_name},
        request=request,
    )
    db.commit()
    db.refresh(res)
    return ResourceOut.model_validate(res)
