from typing import List
from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session, joinedload

from app.database.connection import get_db
from app.database.models import Responder, User
from app.middleware.authorization import record_audit_log, require_roles
from app.schemas.assignment import ResponderAvailabilityUpdate, ResponderOut


router = APIRouter(prefix="/api/responders", tags=["Responders"])


def serialize_responder(resp: Responder) -> ResponderOut:
    active_count = sum(
        1 for a in (resp.assignments or []) if a.status in ("Pending", "Accepted", "Responding", "On Scene")
    )
    completed_count = sum(1 for a in (resp.assignments or []) if a.status == "Resolved")
    return ResponderOut(
        id=resp.id,
        user_id=resp.user_id,
        badge_number=resp.badge_number,
        organization=resp.organization,
        unit_name=resp.unit_name,
        specialization=resp.specialization,
        station_name=resp.station_name,
        city=resp.city,
        latitude=resp.latitude,
        longitude=resp.longitude,
        availability_status=resp.availability_status,
        is_verified=resp.is_verified,
        is_active=resp.user.is_active if resp.user else True,
        full_name=resp.user.full_name if resp.user else None,
        phone=resp.user.phone if resp.user else None,
        email=resp.user.email if resp.user else None,
        active_assignments_count=active_count,
        completed_assignments_count=completed_count,
    )


@router.get("", response_model=List[ResponderOut])
def list_responders(
    current_user: User = Depends(require_roles("ADMIN", "RESPONDER")),
    db: Session = Depends(get_db),
):
    q = db.query(Responder).options(joinedload(Responder.user), joinedload(Responder.assignments))
    if current_user.role == "RESPONDER":
        q = q.filter(Responder.user_id == current_user.id)
    rows = q.order_by(Responder.id.asc()).all()
    return [serialize_responder(r) for r in rows]


@router.patch("/me/availability", response_model=ResponderOut)
def update_my_availability(
    payload: ResponderAvailabilityUpdate,
    request: Request,
    responder_user: User = Depends(require_roles("RESPONDER")),
    db: Session = Depends(get_db),
):
    resp = (
        db.query(Responder)
        .options(joinedload(Responder.user), joinedload(Responder.assignments))
        .filter(Responder.user_id == responder_user.id)
        .first()
    )
    if not resp:
        raise HTTPException(status_code=404, detail="Responder profile not found.")
    resp.availability_status = payload.availability_status
    record_audit_log(
        db=db,
        actor=responder_user,
        action="RESPONDER_AVAILABILITY_UPDATED",
        target_type="responder",
        target_id=str(resp.id),
        details={"availability_status": payload.availability_status},
        request=request,
    )
    db.commit()
    db.refresh(resp)
    return serialize_responder(resp)


@router.patch("/{responder_id}/verify", response_model=ResponderOut)
def verify_responder(
    responder_id: int,
    request: Request,
    admin_user: User = Depends(require_roles("ADMIN")),
    db: Session = Depends(get_db),
):
    resp = (
        db.query(Responder)
        .options(joinedload(Responder.user), joinedload(Responder.assignments))
        .filter(Responder.id == responder_id)
        .first()
    )
    if not resp:
        raise HTTPException(status_code=404, detail="Responder not found.")
    resp.is_verified = True
    record_audit_log(
        db=db,
        actor=admin_user,
        action="RESPONDER_VERIFIED",
        target_type="responder",
        target_id=str(resp.id),
        details={"unit_name": resp.unit_name},
        request=request,
    )
    db.commit()
    db.refresh(resp)
    return serialize_responder(resp)
