from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy.orm import Session, joinedload

from app.config.settings import get_settings
from app.database.connection import get_db
from app.database.models import (
    AIAnalysis,
    Assignment,
    Incident,
    IncidentDuplicate,
    IncidentReview,
    Notification,
    Resource,
    Responder,
    User,
)
from app.middleware.authorization import record_audit_log, require_roles
from app.routes.analytics import get_analytics_summary
from app.routes.assignments import create_assignment, serialize_assignment
from app.routes.incidents import list_incidents_admin, review_incident
from app.routes.responders import serialize_responder
from app.schemas.assignment import (
    AssignmentCreateRequest,
    AssignmentOut,
    AssignmentReassignRequest,
    ResponderActiveUpdate,
    ResponderOut,
    ResponderVerifyUpdate,
)
from app.schemas.incident import (
    AdminClarificationPayload,
    AdminClosePayload,
    AdminIncidentReviewRequest,
    AdminRejectPayload,
    AdminVerifyPayload,
    DuplicateResolveRequest,
    IncidentDuplicateOut,
    IncidentOut,
)
from app.schemas.resource import ResourceOut
from app.services.incident_service import generate_assignment_code, transition_incident_status
from app.services.notification_service import notify_users, ws_manager


router = APIRouter(prefix="/api/admin", tags=["Admin Command Centre"])


@router.get("/dashboard")
def admin_dashboard(
    admin_user: User = Depends(require_roles("ADMIN")),
    db: Session = Depends(get_db),
):
    summary = get_analytics_summary(db=db)
    pending_duplicates = (
        db.query(IncidentDuplicate)
        .filter(IncidentDuplicate.decision_status == "FLAGGED")
        .count()
    )
    unverified_responders = (
        db.query(Responder).filter(Responder.is_verified.is_(False)).count()
    )
    return {
        **summary,
        "pending_duplicates": pending_duplicates,
        "unverified_responders": unverified_responders,
    }


@router.get("/incidents")
def admin_list_incidents(
    search: Optional[str] = Query(None),
    status_filter: Optional[str] = Query(None, alias="status"),
    category: Optional[str] = Query(None),
    priority: Optional[str] = Query(None),
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    sort_by: str = Query("created_at"),
    sort_dir: str = Query("desc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(15, ge=1, le=100),
    admin_user: User = Depends(require_roles("ADMIN")),
    db: Session = Depends(get_db),
):
    return list_incidents_admin(
        search=search,
        status_filter=status_filter,
        category=category,
        priority=priority,
        date_from=date_from,
        date_to=date_to,
        sort_by=sort_by,
        sort_dir=sort_dir,
        page=page,
        page_size=page_size,
        admin_user=admin_user,
        db=db,
    )


@router.post("/incidents/{incident_id}/verify", response_model=IncidentOut)
async def admin_verify_incident(
    incident_id: int,
    payload: AdminVerifyPayload,
    request: Request,
    admin_user: User = Depends(require_roles("ADMIN")),
    db: Session = Depends(get_db),
):
    return await review_incident(
        incident_id=incident_id,
        payload=AdminIncidentReviewRequest(
            action="verify",
            approved_priority=payload.approved_priority,
            admin_notes=payload.admin_notes,
        ),
        request=request,
        admin_user=admin_user,
        db=db,
    )


@router.post("/incidents/{incident_id}/reject", response_model=IncidentOut)
async def admin_reject_incident(
    incident_id: int,
    payload: AdminRejectPayload,
    request: Request,
    admin_user: User = Depends(require_roles("ADMIN")),
    db: Session = Depends(get_db),
):
    return await review_incident(
        incident_id=incident_id,
        payload=AdminIncidentReviewRequest(
            action="reject",
            rejection_reason=payload.rejection_reason,
            admin_notes=payload.admin_notes,
        ),
        request=request,
        admin_user=admin_user,
        db=db,
    )


@router.post("/incidents/{incident_id}/clarification", response_model=IncidentOut)
async def admin_request_clarification(
    incident_id: int,
    payload: AdminClarificationPayload,
    request: Request,
    admin_user: User = Depends(require_roles("ADMIN")),
    db: Session = Depends(get_db),
):
    return await review_incident(
        incident_id=incident_id,
        payload=AdminIncidentReviewRequest(
            action="request_clarification",
            info_request_message=payload.message,
            admin_notes=payload.admin_notes,
        ),
        request=request,
        admin_user=admin_user,
        db=db,
    )


@router.post("/incidents/{incident_id}/close", response_model=IncidentOut)
async def admin_close_incident(
    incident_id: int,
    payload: AdminClosePayload,
    request: Request,
    admin_user: User = Depends(require_roles("ADMIN")),
    db: Session = Depends(get_db),
):
    return await review_incident(
        incident_id=incident_id,
        payload=AdminIncidentReviewRequest(
            action="close",
            admin_notes=payload.closure_notes,
        ),
        request=request,
        admin_user=admin_user,
        db=db,
    )


@router.get("/ai-analyses")
def admin_list_ai_analyses(
    limit: int = Query(30, ge=1, le=100),
    admin_user: User = Depends(require_roles("ADMIN")),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(AIAnalysis)
        .options(joinedload(AIAnalysis.incident))
        .order_by(AIAnalysis.updated_at.desc())
        .limit(limit)
        .all()
    )
    return [
        {
            "id": r.id,
            "incident_id": r.incident_id,
            "incident_code": r.incident.incident_code if r.incident else None,
            "incident_category": r.incident.category if r.incident else None,
            "incident_status": r.incident.status if r.incident else None,
            "status": r.status,
            "is_demo_fallback": r.is_demo_fallback,
            "model_name": r.model_name,
            "processing_time_ms": r.processing_time_ms,
            "detected_category": r.detected_category,
            "recommended_priority": r.recommended_priority,
            "confidence": r.confidence,
            "summary": r.summary,
            "missing_information": r.missing_information or [],
            "raw_error": r.raw_error,
            "updated_at": r.updated_at,
        }
        for r in rows
    ]


@router.get("/duplicates", response_model=List[IncidentDuplicateOut])
def admin_list_duplicates(
    decision_status: Optional[str] = Query(None),
    admin_user: User = Depends(require_roles("ADMIN")),
    db: Session = Depends(get_db),
):
    q = db.query(IncidentDuplicate).options(
        joinedload(IncidentDuplicate.incident),
        joinedload(IncidentDuplicate.candidate_incident),
    )
    if decision_status:
        q = q.filter(IncidentDuplicate.decision_status == decision_status)
    rows = q.order_by(IncidentDuplicate.created_at.desc()).all()
    return [
        IncidentDuplicateOut(
            id=d.id,
            incident_id=d.incident_id,
            incident_code=d.incident.incident_code if d.incident else None,
            candidate_incident_id=d.candidate_incident_id,
            candidate_incident_code=d.candidate_incident.incident_code if d.candidate_incident else None,
            candidate_category=d.candidate_incident.category if d.candidate_incident else None,
            candidate_description=d.candidate_incident.description if d.candidate_incident else None,
            candidate_status=d.candidate_incident.status if d.candidate_incident else None,
            similarity_score=d.similarity_score,
            signals=d.signals,
            decision_status=d.decision_status,
            reviewed_by_id=d.reviewed_by_id,
            decision_note=d.decision_note,
            created_at=d.created_at,
            updated_at=d.updated_at,
        )
        for d in rows
    ]


@router.post("/duplicates/{dup_id}/resolve", response_model=IncidentDuplicateOut)
def admin_resolve_duplicate(
    dup_id: int,
    payload: DuplicateResolveRequest,
    request: Request,
    admin_user: User = Depends(require_roles("ADMIN")),
    db: Session = Depends(get_db),
):
    dup = (
        db.query(IncidentDuplicate)
        .options(
            joinedload(IncidentDuplicate.incident),
            joinedload(IncidentDuplicate.candidate_incident),
        )
        .filter(IncidentDuplicate.id == dup_id)
        .first()
    )
    if not dup:
        raise HTTPException(status_code=404, detail="Duplicate flag record not found.")

    dup.decision_status = payload.decision
    dup.reviewed_by_id = admin_user.id
    dup.decision_note = payload.note

    if payload.decision == "KEPT_SEPARATE" and dup.incident:
        if dup.incident.duplicate_of_id == dup.candidate_incident_id:
            dup.incident.duplicate_of_id = None
            dup.incident.duplicate_score = None

    record_audit_log(
        db=db,
        actor=admin_user,
        action=f"DUPLICATE_{payload.decision}",
        target_type="incident_duplicate",
        target_id=str(dup.id),
        details={
            "incident_id": dup.incident_id,
            "candidate_incident_id": dup.candidate_incident_id,
            "note": payload.note,
        },
        request=request,
    )
    db.commit()
    db.refresh(dup)
    return IncidentDuplicateOut(
        id=dup.id,
        incident_id=dup.incident_id,
        incident_code=dup.incident.incident_code if dup.incident else None,
        candidate_incident_id=dup.candidate_incident_id,
        candidate_incident_code=dup.candidate_incident.incident_code if dup.candidate_incident else None,
        candidate_category=dup.candidate_incident.category if dup.candidate_incident else None,
        candidate_description=dup.candidate_incident.description if dup.candidate_incident else None,
        candidate_status=dup.candidate_incident.status if dup.candidate_incident else None,
        similarity_score=dup.similarity_score,
        signals=dup.signals,
        decision_status=dup.decision_status,
        reviewed_by_id=dup.reviewed_by_id,
        decision_note=dup.decision_note,
        created_at=dup.created_at,
        updated_at=dup.updated_at,
    )


@router.post("/assignments", response_model=AssignmentOut, status_code=status.HTTP_201_CREATED)
async def admin_create_assignment(
    payload: AssignmentCreateRequest,
    request: Request,
    admin_user: User = Depends(require_roles("ADMIN")),
    db: Session = Depends(get_db),
):
    return await create_assignment(payload=payload, request=request, admin_user=admin_user, db=db)


@router.post("/assignments/{assignment_id}/reassign", response_model=AssignmentOut)
async def admin_reassign(
    assignment_id: int,
    payload: AssignmentReassignRequest,
    request: Request,
    admin_user: User = Depends(require_roles("ADMIN")),
    db: Session = Depends(get_db),
):
    old_asgn = (
        db.query(Assignment)
        .options(
            joinedload(Assignment.incident).joinedload(Incident.reporter),
            joinedload(Assignment.responder).joinedload(Responder.user),
        )
        .filter(Assignment.id == assignment_id)
        .first()
    )
    if not old_asgn:
        raise HTTPException(status_code=404, detail="Assignment not found.")

    new_resp = (
        db.query(Responder)
        .options(joinedload(Responder.user))
        .filter(Responder.id == payload.new_responder_id)
        .first()
    )
    if not new_resp:
        raise HTTPException(status_code=404, detail="New responder not found.")
    if not new_resp.is_verified or (new_resp.user and not new_resp.user.is_active):
        raise HTTPException(status_code=400, detail="New responder must be verified and active.")

    old_asgn.status = "Cancelled"
    if old_asgn.responder and old_asgn.responder.availability_status == "Busy":
        old_asgn.responder.availability_status = "Available"

    incident = old_asgn.incident
    new_asgn = Assignment(
        assignment_code=generate_assignment_code(db),
        incident_id=incident.id,
        responder_id=new_resp.id,
        assigned_by_id=admin_user.id,
        status="Pending",
        admin_instructions=payload.admin_instructions or old_asgn.admin_instructions,
        recommended_resource_ids=old_asgn.recommended_resource_ids,
        ai_recommendation_note=old_asgn.ai_recommendation_note,
    )
    db.add(new_asgn)

    transition_incident_status(
        db=db,
        incident=incident,
        new_status="ASSIGNED",
        changed_by_id=admin_user.id,
        note=f"Reassigned from {old_asgn.responder.unit_name if old_asgn.responder else 'previous unit'} to {new_resp.unit_name}. {payload.reason or ''}".strip(),
    )

    if old_asgn.responder and old_asgn.responder.user:
        await notify_users(
            db=db,
            users=[old_asgn.responder.user],
            event_type="assignment_cancelled",
            title=f"Assignment Cancelled: {incident.incident_code}",
            message=f"Reassigned to another unit by command centre. {payload.reason or ''}".strip(),
            incident_id=incident.id,
        )
    if new_resp.user:
        await notify_users(
            db=db,
            users=[new_resp.user],
            event_type="new_assignment",
            title=f"New Assignment: {incident.incident_code}",
            message=f"Assigned to {incident.category}. Please review and accept.",
            incident_id=incident.id,
        )

    record_audit_log(
        db=db,
        actor=admin_user,
        action="ASSIGNMENT_REASSIGNED",
        target_type="assignment",
        target_id=incident.incident_code,
        details={"old_assignment_id": old_asgn.id, "new_responder_id": new_resp.id},
        request=request,
    )
    db.commit()
    db.refresh(new_asgn)
    await ws_manager.broadcast_public_map({"type": "map_update", "action": "incident_updated", "incident_id": incident.id})
    return serialize_assignment(new_asgn)


@router.get("/responders", response_model=List[ResponderOut])
def admin_list_responders(
    admin_user: User = Depends(require_roles("ADMIN")),
    db: Session = Depends(get_db),
):
    rows = db.query(Responder).options(joinedload(Responder.user), joinedload(Responder.assignments)).order_by(Responder.id.asc()).all()
    return [serialize_responder(r) for r in rows]


@router.patch("/responders/{responder_id}/verify", response_model=ResponderOut)
def admin_verify_responder(
    responder_id: int,
    payload: ResponderVerifyUpdate,
    request: Request,
    admin_user: User = Depends(require_roles("ADMIN")),
    db: Session = Depends(get_db),
):
    resp = db.query(Responder).options(joinedload(Responder.user), joinedload(Responder.assignments)).filter(Responder.id == responder_id).first()
    if not resp:
        raise HTTPException(status_code=404, detail="Responder not found.")
    resp.is_verified = payload.is_verified
    record_audit_log(
        db=db,
        actor=admin_user,
        action="RESPONDER_VERIFIED" if payload.is_verified else "RESPONDER_UNVERIFIED",
        target_type="responder",
        target_id=str(resp.id),
        details={"note": payload.note},
        request=request,
    )
    db.commit()
    db.refresh(resp)
    return serialize_responder(resp)


@router.patch("/responders/{responder_id}/active", response_model=ResponderOut)
def admin_toggle_responder_active(
    responder_id: int,
    payload: ResponderActiveUpdate,
    request: Request,
    admin_user: User = Depends(require_roles("ADMIN")),
    db: Session = Depends(get_db),
):
    resp = db.query(Responder).options(joinedload(Responder.user), joinedload(Responder.assignments)).filter(Responder.id == responder_id).first()
    if not resp or not resp.user:
        raise HTTPException(status_code=404, detail="Responder not found.")
    resp.user.is_active = payload.is_active
    record_audit_log(
        db=db,
        actor=admin_user,
        action="RESPONDER_ACTIVATED" if payload.is_active else "RESPONDER_DEACTIVATED",
        target_type="responder",
        target_id=str(resp.id),
        request=request,
    )
    db.commit()
    db.refresh(resp)
    return serialize_responder(resp)


@router.get("/resources", response_model=List[ResourceOut])
def admin_list_resources(
    admin_user: User = Depends(require_roles("ADMIN")),
    db: Session = Depends(get_db),
):
    rows = db.query(Resource).order_by(Resource.name.asc()).all()
    return [ResourceOut.model_validate(r) for r in rows]


@router.post("/demo/reset")
def admin_reset_demo_data(
    request: Request,
    admin_user: User = Depends(require_roles("ADMIN")),
    db: Session = Depends(get_db),
):
    settings = get_settings()
    if settings.ENVIRONMENT.lower() == "production":
        raise HTTPException(status_code=403, detail="Demo reset is disabled in production.")

    demo_incidents = db.query(Incident).filter(Incident.is_demo.is_(True)).all()
    for inc in demo_incidents:
        db.delete(inc)
    db.query(Resource).filter(Resource.is_demo.is_(True)).delete(synchronize_session=False)
    db.commit()

    from seed_dev import seed_demo_data
    seed_demo_data(db)

    record_audit_log(
        db=db,
        actor=admin_user,
        action="DEMO_ENVIRONMENT_RESET",
        target_type="system",
        target_id="demo",
        request=request,
    )
    db.commit()
    return {"status": "reset_complete", "message": "Isolated demonstration incidents and resources restored."}
