from datetime import datetime, timezone
from typing import List
from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session, joinedload

from app.database.connection import get_db
from app.database.models import Assignment, Incident, Responder, User
from app.middleware.authorization import record_audit_log, require_roles
from app.schemas.assignment import (
    AssignmentCreateRequest,
    AssignmentOut,
    AssignmentStatusUpdateRequest,
)
from app.services.incident_service import generate_assignment_code, transition_incident_status
from app.services.notification_service import notify_users, ws_manager


router = APIRouter(prefix="/api/assignments", tags=["Assignments"])


def serialize_assignment(a: Assignment) -> AssignmentOut:
    inc = a.incident
    loc = inc.location if inc else None
    resp = a.responder
    return AssignmentOut(
        id=a.id,
        assignment_code=a.assignment_code,
        incident_id=a.incident_id,
        responder_id=a.responder_id,
        assigned_by_id=a.assigned_by_id,
        status=a.status,
        admin_instructions=a.admin_instructions,
        recommended_resource_ids=a.recommended_resource_ids,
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
        incident_status=inc.status if inc else None,
        incident_description=inc.description if inc else None,
        incident_address=loc.address_text if loc else None,
        incident_latitude=loc.latitude if loc else None,
        incident_longitude=loc.longitude if loc else None,
        responder_unit=resp.unit_name if resp else None,
        responder_name=resp.user.full_name if (resp and resp.user) else None,
        responder_organization=resp.organization if resp else None,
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
    if incident.status not in ("VERIFIED", "ASSIGNMENT_DECLINED", "ASSIGNED"):
        raise HTTPException(
            status_code=400,
            detail=f"Incident must be VERIFIED before assignment (current status: {incident.status}).",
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
    if responder.user and not responder.user.is_active:
        raise HTTPException(status_code=400, detail="Responder account is deactivated.")

    assignment = Assignment(
        assignment_code=generate_assignment_code(db),
        incident_id=incident.id,
        responder_id=responder.id,
        assigned_by_id=admin_user.id,
        status="Pending",
        admin_instructions=payload.admin_instructions,
        recommended_resource_ids=payload.recommended_resource_ids,
        ai_recommendation_note=payload.ai_recommendation_note,
    )
    db.add(assignment)

    transition_incident_status(
        db=db,
        incident=incident,
        new_status="ASSIGNED",
        changed_by_id=admin_user.id,
        note=f"Assigned to {responder.unit_name} ({responder.organization}) by administrator.",
    )

    record_audit_log(
        db=db,
        actor=admin_user,
        action="ASSIGNMENT_APPROVED",
        target_type="assignment",
        target_id=incident.incident_code,
        details={"assignment_code": assignment.assignment_code, "responder_id": responder.id, "unit_name": responder.unit_name},
        request=request,
    )

    if responder.user:
        await notify_users(
            db=db,
            users=[responder.user],
            event_type="new_assignment",
            title=f"New Assignment: {incident.incident_code}",
            message=f"{incident.category} assigned to {responder.unit_name}. {payload.admin_instructions or ''}".strip(),
            incident_id=incident.id,
        )
    if incident.reporter:
        await notify_users(
            db=db,
            users=[incident.reporter],
            event_type="responder_assigned",
            title=f"Responder Assigned: {incident.incident_code}",
            message=f"Authorized response team {responder.unit_name} has been assigned to your report.",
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
    normalized_status = {
        "Acknowledged": "Accepted",
        "En Route": "Responding",
    }.get(payload.status, payload.status)

    assignment.status = normalized_status
    if payload.progress_note:
        assignment.progress_note = payload.progress_note
    if normalized_status == "Accepted":
        if not assignment.accepted_at:
            assignment.accepted_at = now
        assignment.responder.availability_status = "Busy"
    elif normalized_status == "Declined":
        if not payload.decline_reason:
            raise HTTPException(status_code=400, detail="Please provide a reason when declining an assignment.")
        assignment.decline_reason = payload.decline_reason
    elif normalized_status == "Resolved":
        assignment.completed_at = now
        assignment.responder.availability_status = "Available"

    incident = assignment.incident
    status_map = {
        "Accepted": "ACCEPTED",
        "Responding": "RESPONDING",
        "On Scene": "ON_SCENE",
        "Resolved": "RESOLVED",
        "Declined": "ASSIGNMENT_DECLINED",
        "Cancelled": "VERIFIED",
    }
    new_inc_status = status_map[normalized_status]
    if new_inc_status == "RESOLVED":
        incident.resolved_at = now

    note_text = payload.progress_note or payload.decline_reason or f"Responder updated status to {normalized_status}."
    transition_incident_status(
        db=db,
        incident=incident,
        new_status=new_inc_status,
        changed_by_id=responder_user.id,
        note=f"[{assignment.responder.unit_name}] {note_text}",
    )

    record_audit_log(
        db=db,
        actor=responder_user,
        action=f"RESPONDER_STATUS_{normalized_status.upper().replace(' ', '_')}",
        target_type="assignment",
        target_id=str(assignment.id),
        details={"incident_code": incident.incident_code, "note": note_text},
        request=request,
    )

    admins = db.query(User).filter(User.role == "ADMIN", User.is_active.is_(True)).all()
    admin_event = (
        "assignment_accepted"
        if normalized_status == "Accepted"
        else ("assignment_declined" if normalized_status == "Declined" else "incident_progress")
    )
    await notify_users(
        db=db,
        users=admins,
        event_type=admin_event,
        title=f"{incident.incident_code}: {normalized_status}",
        message=f"{assignment.responder.unit_name} — {note_text}",
        incident_id=incident.id,
    )

    if incident.reporter and normalized_status in ("Accepted", "Responding", "On Scene", "Resolved"):
        citizen_event = (
            "response_started"
            if normalized_status in ("Accepted", "Responding", "On Scene")
            else "incident_resolved"
        )
        await notify_users(
            db=db,
            users=[incident.reporter],
            event_type=citizen_event,
            title=f"Update on {incident.incident_code}: {new_inc_status}",
            message=f"{assignment.responder.unit_name} — {note_text}",
            incident_id=incident.id,
        )

    db.commit()
    db.refresh(assignment)
    await ws_manager.broadcast_public_map({"type": "map_update", "action": "incident_updated", "incident_id": incident.id})
    return serialize_assignment(assignment)
