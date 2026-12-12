from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.database.models import Resource, User
from app.middleware.authorization import record_audit_log, require_roles
from app.schemas.resource import ResourceAvailabilityPatch, ResourceCreateRequest, ResourceOut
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


@router.put("/{resource_id}", response_model=ResourceOut)
def update_resource(
    resource_id: int,
    payload: ResourceCreateRequest,
    request: Request,
    admin_user: User = Depends(require_roles("ADMIN")),
    db: Session = Depends(get_db),
):
    res = db.query(Resource).filter(Resource.id == resource_id).first()
    if not res:
        raise HTTPException(status_code=404, detail="Resource not found.")

    for key, val in payload.model_dump().items():
        setattr(res, key, val)
    if payload.verification_status == "Verified":
        res.last_verified_date = datetime.now(timezone.utc)

    record_audit_log(
        db=db,
        actor=admin_user,
        action="RESOURCE_UPDATED",
        target_type="resource",
        target_id=str(res.id),
        details={"name": res.name, "availability_status": res.availability_status},
        request=request,
    )
    db.commit()
    db.refresh(res)
    return ResourceOut.model_validate(res)


@router.patch("/{resource_id}/availability", response_model=ResourceOut)
def update_resource_availability(
    resource_id: int,
    payload: ResourceAvailabilityPatch,
    request: Request,
    admin_user: User = Depends(require_roles("ADMIN")),
    db: Session = Depends(get_db),
):
    res = db.query(Resource).filter(Resource.id == resource_id).first()
    if not res:
        raise HTTPException(status_code=404, detail="Resource not found.")

    res.availability_status = payload.availability_status
    if payload.verification_status:
        res.verification_status = payload.verification_status
    res.last_verified_date = datetime.now(timezone.utc)

    record_audit_log(
        db=db,
        actor=admin_user,
        action="RESOURCE_AVAILABILITY_UPDATED",
        target_type="resource",
        target_id=str(res.id),
        details={"availability_status": res.availability_status, "verification_status": res.verification_status},
        request=request,
    )
    db.commit()
    db.refresh(res)
    return ResourceOut.model_validate(res)


@router.delete("/{resource_id}")
def delete_resource(
    resource_id: int,
    request: Request,
    admin_user: User = Depends(require_roles("ADMIN")),
    db: Session = Depends(get_db),
):
    res = db.query(Resource).filter(Resource.id == resource_id).first()
    if not res:
        raise HTTPException(status_code=404, detail="Resource not found.")

    name = res.name
    db.delete(res)
    record_audit_log(
        db=db,
        actor=admin_user,
        action="RESOURCE_DELETED",
        target_type="resource",
        target_id=str(resource_id),
        details={"name": name},
        request=request,
    )
    db.commit()
    return {"status": "deleted", "id": resource_id}
