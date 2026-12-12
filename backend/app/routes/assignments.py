from datetime import datetime, timezone
from typing import List
from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session, joinedload

from app.database.connection import get_db
from app.database.models import Assignment, Incident, Responder, StatusHistory, User
from app.middleware.authorization import record_audit_log, require_roles
from app.schemas.assignment import (
    AssignmentCreateRequest,
    AssignmentOut,
    AssignmentStatusUpdateRequest,
)
from app.services.notification_service import notify_users, ws_manager


router = APIRouter(prefix="/api/assignments", tags=["Assignments"])


def serialize_assignment(a: Assignment) -> AssignmentOut:
    inc = a.incident
    loc = inc.location if inc else None
    resp = a.responder
    return AssignmentOut(
        id=a.id,
        incident_id=a.incident_id,
        responder_id=a.responder_id,
        assigned_by_id=a.assigned_by_id,
        status=a.status,
        admin_instructions=a.admin_instructions,
        ai_recommendation_note=a.ai_recommendation_note,
        decline_reason=a.decline_reason,
        progress_note=a.progress_note,
        assigned_at=a.assigned_at,
        accepted_at=a.accepted_at,
        completed_at=a.completed_at,
        updated_at=a.updated_at,
        incident_code=inc.incident_code if inc else None,
        incident_title=inc.title if inc else None,
        incident_category=inc.category if inc else None,
        incident_priority=(inc.approved_priority or inc.ai_recommended_priority or inc.reporter_severity) if inc else None,
        incident_description=inc.description if inc else None,
        incident_address=loc.address_text if loc else None,
        incident_latitude=loc.latitude if loc else None,
        incident_longitude=loc.longitude if loc else None,
        responder_unit=resp.unit_name if resp else None,
        responder_name=resp.user.full_name if (resp and resp.user) else None,
    )


@router.post("", response_model=AssignmentOut, status_code=status.HTTP_201_CREATED)
async def create_assignment(
    payload: AssignmentCreateRequest,
    request: Request,
    admin_user: User = Depends(require_roles("ADMIN")),
    db: Session = Depends(get_db),
):
    incident = (
        db.query(Incident)
        .options(joinedload(Incident.location), joinedload(Incident.reporter))
        .filter(Incident.id == payload.incident_id)
        .first()
    )
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found.")
    if incident.status in ("Pending Verification", "Rejected", "Resolved"):
        raise HTTPException(
            status_code=400,
            detail=f"Incident must be verified before assignment (current status: {incident.status}).",
        )

    responder = (
        db.query(Responder)
        .options(joinedload(Responder.user))
        .filter(Responder.id == payload.responder_id)
        .first()
    )
    if not responder:
        raise HTTPException(status_code=404, detail="Responder not found.")
    if not responder.is_verified:
        raise HTTPException(status_code=400, detail="Responder must be verified by an administrator first.")

    assignment = Assignment(
        incident_id=incident.id,
        responder_id=responder.id,
        assigned_by_id=admin_user.id,
        status="Pending",
        admin_instructions=payload.admin_instructions,
        ai_recommendation_note=payload.ai_recommendation_note,
    )
    db.add(assignment)

    old_status = incident.status
    incident.status = "Assigned"
    db.add(
        StatusHistory(
            incident_id=incident.id,
            changed_by_id=admin_user.id,
            old_status=old_status,
            new_status="Assigned",
            note=f"Assigned to {responder.unit_name} by administrator.",
        )
    )

    record_audit_log(
        db=db,
        actor=admin_user,
        action="ASSIGNMENT_APPROVED",
        target_type="assignment",
        target_id=incident.incident_code,
        details={"responder_id": responder.id, "unit_name": responder.unit_name},
        request=request,
    )

    targets = [u for u in [responder.user, incident.reporter] if u is not None]
    await notify_users(
        db=db,
        users=targets,
        event_type="responder_assigned",
        title=f"Assignment for {incident.incident_code}",
        message=f"Unit {responder.unit_name} assigned to {incident.category}.",
        incident_id=incident.id,
    )

    db.commit()
    db.refresh(assignment)
    await ws_manager.broadcast_public_map({"type": "map_update", "action": "incident_assigned", "incident_id": incident.id})
    return serialize_assignment(assignment)


@router.get("", response_model=List[AssignmentOut])
def list_assignments(
    current_user: User = Depends(require_roles("ADMIN", "RESPONDER")),
    db: Session = Depends(get_db),
):
    q = db.query(Assignment).options(
        joinedload(Assignment.incident).joinedload(Incident.location),
        joinedload(Assignment.responder).joinedload(Responder.user),
    )
    if current_user.role == "RESPONDER":
        resp = db.query(Responder).filter(Responder.user_id == current_user.id).first()
        if not resp:
            return []
        q = q.filter(Assignment.responder_id == resp.id)

    rows = q.order_by(Assignment.assigned_at.desc()).all()
    return [serialize_assignment(a) for a in rows]


@router.patch("/{assignment_id}/status", response_model=AssignmentOut)
async def update_assignment_status(
    assignment_id: int,
    payload: AssignmentStatusUpdateRequest,
    request: Request,
    responder_user: User = Depends(require_roles("RESPONDER")),
    db: Session = Depends(get_db),
):
    assignment = (
        db.query(Assignment)
        .options(
            joinedload(Assignment.incident).joinedload(Incident.location),
            joinedload(Assignment.incident).joinedload(Incident.reporter),
            joinedload(Assignment.responder).joinedload(Responder.user),
        )
        .filter(Assignment.id == assignment_id)
        .first()
    )
    if not assignment:
        raise HTTPException(status_code=404, detail="Assignment not found.")
    if not assignment.responder or assignment.responder.user_id != responder_user.id:
        raise HTTPException(status_code=403, detail="You can only update your own assignments.")

    now = datetime.now(timezone.utc)
    assignment.status = payload.status
    if payload.progress_note:
        assignment.progress_note = payload.progress_note
    if payload.status in ("Accepted", "Acknowledged") and not assignment.accepted_at:
        assignment.accepted_at = now
        assignment.responder.availability_status = "Busy"
    elif payload.status == "Declined":
        if not payload.decline_reason:
            raise HTTPException(status_code=400, detail="Please provide a reason when declining an assignment.")
        assignment.decline_reason = payload.decline_reason
    elif payload.status == "Resolved":
        assignment.completed_at = now
        assignment.responder.availability_status = "Available"

    incident = assignment.incident
    old_inc_status = incident.status
    status_map = {
        "Accepted": "Assigned",
        "Acknowledged": "Assigned",
        "En Route": "En Route",
        "On Scene": "On Scene",
        "Resolved": "Resolved",
        "Declined": "Verified",  # Returns to verified queue for admin reassignment
    }
    new_inc_status = status_map[payload.status]
    incident.status = new_inc_status
    if new_inc_status == "Resolved":
        incident.resolved_at = now

    note_text = payload.progress_note or payload.decline_reason or f"Responder updated status to {payload.status}."
    db.add(
        StatusHistory(
            incident_id=incident.id,
            changed_by_id=responder_user.id,
            old_status=old_inc_status,
            new_status=new_inc_status,
            note=f"[{assignment.responder.unit_name}] {note_text}",
        )
    )

    record_audit_log(
        db=db,
        actor=responder_user,
        action=f"RESPONDER_STATUS_{payload.status.upper().replace(' ', '_')}",
        target_type="assignment",
        target_id=str(assignment.id),
        details={"incident_code": incident.incident_code, "note": note_text},
        request=request,
    )

    admins = db.query(User).filter(User.role == "ADMIN", User.is_active.is_(True)).all()
    recipients = admins + ([incident.reporter] if incident.reporter else [])
    event_type = (
        "assignment_accepted"
        if payload.status == "Accepted"
        else ("incident_resolved" if payload.status == "Resolved" else "status_updated")
    )
    await notify_users(
        db=db,
        users=recipients,
        event_type=event_type,
        title=f"{incident.incident_code}: {payload.status}",
        message=f"{assignment.responder.unit_name} — {note_text}",
        incident_id=incident.id,
    )

    db.commit()
    db.refresh(assignment)
    await ws_manager.broadcast_public_map({"type": "map_update", "action": "incident_updated", "incident_id": incident.id})
    return serialize_assignment(assignment)
