from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Request, Response, UploadFile, status
from sqlalchemy import asc, desc, or_
from sqlalchemy.orm import Session, joinedload

from app.agents.agent_orchestrator import run_incident_pipeline
from app.config.settings import get_settings
from app.database.connection import get_db
from app.database.models import Incident, IncidentLocation, StatusHistory, User
from app.middleware.authentication import get_current_user, get_optional_user
from app.middleware.authorization import rate_limiter, record_audit_log, require_roles
from app.schemas.incident import (
    AdminIncidentReviewRequest,
    IncidentOut,
    PublicIncidentMapItem,
    SOSCreateRequest,
)
from app.services.incident_service import create_and_process_incident, serialize_incident
from app.services.notification_service import notify_users, ws_manager
from app.services.storage_service import read_media_bytes, validate_and_read_audio, validate_and_read_image
from app.utils.validation import ALLOWED_CATEGORIES, ALLOWED_LANGUAGES, ALLOWED_SEVERITIES


router = APIRouter(prefix="/api/incidents", tags=["Incidents"])


@router.post("", response_model=IncidentOut, status_code=status.HTTP_201_CREATED)
async def submit_incident(
    request: Request,
    category: str = Form(...),
    description: str = Form(...),
    reporter_severity: str = Form("Medium"),
    language: str = Form("en"),
    latitude: Optional[float] = Form(None),
    longitude: Optional[float] = Form(None),
    accuracy_meters: Optional[float] = Form(None),
    location_source: str = Form("unknown"),
    address_text: Optional[str] = Form(None),
    contact_phone: Optional[str] = Form(None),
    images: List[UploadFile] = File(default=[]),
    audio: Optional[UploadFile] = File(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    settings = get_settings()
    rate_limiter.check(f"report:{current_user.id}", settings.REPORT_RATE_LIMIT_PER_MIN, 60)

    if category not in ALLOWED_CATEGORIES:
        raise HTTPException(status_code=400, detail=f"Invalid category. Allowed: {ALLOWED_CATEGORIES}")
    if reporter_severity not in ALLOWED_SEVERITIES:
        raise HTTPException(status_code=400, detail=f"Invalid severity. Allowed: {ALLOWED_SEVERITIES}")
    if language not in ALLOWED_LANGUAGES:
        raise HTTPException(status_code=400, detail=f"Invalid language. Allowed: {ALLOWED_LANGUAGES}")
    if len(description.strip()) < 10 and audio is None:
        raise HTTPException(
            status_code=400,
            detail="Please provide a description (at least 10 characters) or a voice recording.",
        )

    if len(images) > settings.MAX_UPLOAD_FILES:
        raise HTTPException(
            status_code=400,
            detail=f"Maximum {settings.MAX_UPLOAD_FILES} images allowed per incident.",
        )

    image_uploads = []
    for img in images:
        if img.filename:
            image_uploads.append(await validate_and_read_image(img))

    audio_upload = None
    if audio and audio.filename:
        audio_upload = await validate_and_read_audio(audio)

    if audio_upload and image_uploads:
        input_mode = "multimodal"
    elif audio_upload:
        input_mode = "voice"
    elif image_uploads:
        input_mode = "multimodal"
    else:
        input_mode = "text"

    incident = await create_and_process_incident(
        db=db,
        reporter=current_user,
        category=category,
        description=description.strip() or "(Voice report attached)",
        reporter_severity=reporter_severity,
        language=language,
        input_mode=input_mode,
        is_sos=False,
        latitude=latitude,
        longitude=longitude,
        accuracy_meters=accuracy_meters,
        location_source=location_source,
        address_text=address_text,
        contact_phone=contact_phone,
        image_uploads=image_uploads,
        audio_upload=audio_upload,
    )

    record_audit_log(
        db=db,
        actor=current_user,
        action="INCIDENT_SUBMITTED",
        target_type="incident",
        target_id=incident.incident_code,
        details={"category": category, "input_mode": input_mode, "ai_status": incident.ai_analysis.status if incident.ai_analysis else None},
        request=request,
    )
    db.commit()
    db.refresh(incident)

    return IncidentOut(**serialize_incident(incident, current_user))


@router.post("/sos", response_model=IncidentOut, status_code=status.HTTP_201_CREATED)
async def trigger_sos(
    payload: SOSCreateRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    settings = get_settings()
    if not payload.confirmed:
        raise HTTPException(
            status_code=400,
            detail="Explicit user confirmation is required before triggering an SOS distress report.",
        )

    rate_limiter.check(f"sos:{current_user.id}", 1, settings.SOS_RATE_LIMIT_SECONDS)

    incident = await create_and_process_incident(
        db=db,
        reporter=current_user,
        category="Other Disaster Distress",
        description=payload.message or "Emergency SOS distress alert triggered by citizen.",
        reporter_severity="Critical",
        language=payload.language,
        input_mode="sos",
        is_sos=True,
        latitude=payload.latitude,
        longitude=payload.longitude,
        accuracy_meters=payload.accuracy_meters,
        location_source="gps" if payload.latitude is not None else "manual",
        address_text=payload.address_text,
        contact_phone=payload.contact_phone or current_user.phone,
    )

    record_audit_log(
        db=db,
        actor=current_user,
        action="SOS_DISTRESS_TRIGGERED",
        target_type="incident",
        target_id=incident.incident_code,
        details={"has_gps": payload.latitude is not None},
        request=request,
    )
    db.commit()
    db.refresh(incident)
    return IncidentOut(**serialize_incident(incident, current_user))


@router.get("/my")
def get_my_incidents(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    incidents = (
        db.query(Incident)
        .options(
            joinedload(Incident.location),
            joinedload(Incident.media),
            joinedload(Incident.ai_analysis),
            joinedload(Incident.status_history),
        )
        .filter(Incident.reporter_id == current_user.id)
        .order_by(Incident.created_at.desc())
        .all()
    )
    serialized = [IncidentOut(**serialize_incident(inc, current_user)) for inc in incidents]
    pending = sum(1 for i in incidents if i.status in ("Pending Verification", "Needs Info"))
    active = sum(1 for i in incidents if i.status in ("Verified", "Assigned", "En Route", "On Scene"))
    resolved = sum(1 for i in incidents if i.status == "Resolved")
    return {
        "counts": {
            "total": len(incidents),
            "pending": pending,
            "active": active,
            "resolved": resolved,
        },
        "items": serialized,
    }


@router.get("/public-map", response_model=List[PublicIncidentMapItem])
def get_public_map_incidents(
    category: Optional[str] = Query(None),
    priority: Optional[str] = Query(None),
    include_resolved: bool = Query(False),
    db: Session = Depends(get_db),
):
    q = (
        db.query(Incident)
        .join(IncidentLocation)
        .options(joinedload(Incident.location))
        .filter(IncidentLocation.is_coordinate_valid.is_(True))
        .filter(Incident.status != "Rejected")
    )
    if not include_resolved:
        q = q.filter(Incident.status != "Resolved")
    if category:
        q = q.filter(Incident.category == category)
    if priority:
        q = q.filter(
            or_(
                Incident.approved_priority == priority,
                (Incident.approved_priority.is_(None) & (Incident.ai_recommended_priority == priority)),
                (
                    Incident.approved_priority.is_(None)
                    & Incident.ai_recommended_priority.is_(None)
                    & (Incident.reporter_severity == priority)
                ),
            )
        )

    incidents = q.order_by(Incident.created_at.desc()).limit(250).all()
    items = []
    for inc in incidents:
        if not inc.location or inc.location.latitude is None or inc.location.longitude is None:
            continue
        items.append(
            PublicIncidentMapItem(
                id=inc.id,
                incident_code=inc.incident_code,
                is_sos=inc.is_sos,
                is_demo=inc.is_demo,
                title=inc.title,
                category=inc.category,
                reporter_severity=inc.reporter_severity,
                ai_recommended_priority=inc.ai_recommended_priority,
                approved_priority=inc.approved_priority,
                status=inc.status,
                latitude=inc.location.latitude,
                longitude=inc.location.longitude,
                city=inc.location.city,
                address_text=inc.location.address_text,
                created_at=inc.created_at,
            )
        )
    return items


@router.get("/track/{incident_code}")
def track_incident_by_code(
    incident_code: str,
    viewer: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    incident = (
        db.query(Incident)
        .options(
            joinedload(Incident.location),
            joinedload(Incident.ai_analysis),
            joinedload(Incident.status_history),
            joinedload(Incident.media),
        )
        .filter(Incident.incident_code == incident_code.strip().upper())
        .first()
    )
    if not incident:
        raise HTTPException(status_code=404, detail="Incident code not found.")

    return {
        "incident_code": incident.incident_code,
        "category": incident.category,
        "status": incident.status,
        "reporter_severity": incident.reporter_severity,
        "ai_recommended_priority": incident.ai_recommended_priority,
        "approved_priority": incident.approved_priority,
        "is_demo": incident.is_demo,
        "created_at": incident.created_at,
        "updated_at": incident.updated_at,
        "city": incident.location.city if incident.location else None,
        "status_history": [
            {
                "old_status": h.old_status,
                "new_status": h.new_status,
                "note": h.note,
                "created_at": h.created_at,
            }
            for h in incident.status_history
        ],
        "full_detail": serialize_incident(incident, viewer) if viewer and (viewer.role == "ADMIN" or viewer.id == incident.reporter_id) else None,
    }


@router.get("")
def list_incidents_admin(
    search: Optional[str] = Query(None),
    status_filter: Optional[str] = Query(None, alias="status"),
    category: Optional[str] = Query(None),
    priority: Optional[str] = Query(None),
    sort_by: str = Query("created_at"),
    sort_dir: str = Query("desc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(15, ge=1, le=100),
    admin_user: User = Depends(require_roles("ADMIN")),
    db: Session = Depends(get_db),
):
    q = db.query(Incident).options(
        joinedload(Incident.location),
        joinedload(Incident.media),
        joinedload(Incident.ai_analysis),
        joinedload(Incident.status_history),
        joinedload(Incident.reporter),
    )
    if search:
        like = f"%{search.strip()}%"
        q = q.filter(
            or_(
                Incident.incident_code.ilike(like),
                Incident.description.ilike(like),
                Incident.category.ilike(like),
            )
        )
    if status_filter:
        q = q.filter(Incident.status == status_filter)
    if category:
        q = q.filter(Incident.category == category)
    if priority:
        q = q.filter(
            or_(
                Incident.approved_priority == priority,
                (Incident.approved_priority.is_(None) & (Incident.ai_recommended_priority == priority)),
            )
        )

    total = q.count()
    sort_col = {
        "created_at": Incident.created_at,
        "status": Incident.status,
        "category": Incident.category,
        "incident_code": Incident.incident_code,
    }.get(sort_by, Incident.created_at)
    order_fn = desc if sort_dir.lower() == "desc" else asc

    rows = q.order_by(order_fn(sort_col)).offset((page - 1) * page_size).limit(page_size).all()
    return {
        "total": total,
        "page": page,
        "page_size": page_size,
        "items": [IncidentOut(**serialize_incident(r, admin_user)) for r in rows],
    }


@router.get("/{incident_id}", response_model=IncidentOut)
def get_incident_detail(
    incident_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    incident = (
        db.query(Incident)
        .options(
            joinedload(Incident.location),
            joinedload(Incident.media),
            joinedload(Incident.ai_analysis),
            joinedload(Incident.status_history),
            joinedload(Incident.assignments),
            joinedload(Incident.reporter),
        )
        .filter(Incident.id == incident_id)
        .first()
    )
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found.")

    is_assigned_responder = current_user.role == "RESPONDER" and any(
        a.responder and a.responder.user_id == current_user.id for a in incident.assignments
    )
    if current_user.role != "ADMIN" and current_user.id != incident.reporter_id and not is_assigned_responder:
        raise HTTPException(status_code=403, detail="Not authorized to view this incident.")

    return IncidentOut(**serialize_incident(incident, current_user))


@router.get("/{incident_id}/media/{media_id}")
def download_incident_media(
    incident_id: int,
    media_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    incident = (
        db.query(Incident)
        .options(joinedload(Incident.media), joinedload(Incident.assignments))
        .filter(Incident.id == incident_id)
        .first()
    )
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found.")

    is_assigned_responder = current_user.role == "RESPONDER" and any(
        a.responder and a.responder.user_id == current_user.id for a in incident.assignments
    )
    if current_user.role != "ADMIN" and current_user.id != incident.reporter_id and not is_assigned_responder:
        raise HTTPException(status_code=403, detail="Not authorized to access incident media.")

    media = next((m for m in incident.media if m.id == media_id), None)
    if not media:
        raise HTTPException(status_code=404, detail="Media item not found.")

    data = read_media_bytes(media.storage_provider, media.storage_path)
    return Response(content=data, media_type=media.mime_type)


@router.patch("/{incident_id}/review", response_model=IncidentOut)
async def review_incident(
    incident_id: int,
    payload: AdminIncidentReviewRequest,
    request: Request,
    admin_user: User = Depends(require_roles("ADMIN")),
    db: Session = Depends(get_db),
):
    incident = (
        db.query(Incident)
        .options(
            joinedload(Incident.location),
            joinedload(Incident.media),
            joinedload(Incident.ai_analysis),
            joinedload(Incident.status_history),
            joinedload(Incident.reporter),
        )
        .filter(Incident.id == incident_id)
        .first()
    )
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found.")

    old_status = incident.status
    note = payload.admin_notes or ""

    if payload.action == "verify":
        incident.status = "Verified"
        incident.verified_by_id = admin_user.id
        incident.verified_at = datetime.now(timezone.utc)
        if payload.approved_priority:
            incident.approved_priority = payload.approved_priority
        elif not incident.approved_priority:
            incident.approved_priority = incident.ai_recommended_priority or incident.reporter_severity
        note = note or f"Incident verified by administrator ({incident.approved_priority} priority)."
        event_type = "incident_verified"
    elif payload.action == "reject":
        if not payload.rejection_reason:
            raise HTTPException(status_code=400, detail="Rejection reason is required.")
        incident.status = "Rejected"
        incident.rejection_reason = payload.rejection_reason
        note = f"Rejected: {payload.rejection_reason}"
        event_type = "status_updated"
    elif payload.action == "request_info":
        incident.status = "Needs Info"
        msg = payload.info_request_message or "Administrator requested additional details."
        note = f"Additional info requested: {msg}"
        event_type = "info_requested"
    elif payload.action == "update_priority":
        if not payload.approved_priority:
            raise HTTPException(status_code=400, detail="approved_priority is required.")
        incident.approved_priority = payload.approved_priority
        note = note or f"Approved priority updated to {payload.approved_priority}."
        event_type = "status_updated"
    else:  # add_note
        note = payload.admin_notes or "Administrative note added."
        event_type = "status_updated"

    if payload.admin_notes:
        incident.admin_notes = payload.admin_notes

    db.add(
        StatusHistory(
            incident_id=incident.id,
            changed_by_id=admin_user.id,
            old_status=old_status,
            new_status=incident.status,
            note=note,
        )
    )

    record_audit_log(
        db=db,
        actor=admin_user,
        action=f"ADMIN_INCIDENT_{payload.action.upper()}",
        target_type="incident",
        target_id=incident.incident_code,
        details={
            "old_status": old_status,
            "new_status": incident.status,
            "approved_priority": incident.approved_priority,
            "note": note,
        },
        request=request,
    )

    if incident.reporter:
        await notify_users(
            db=db,
            users=[incident.reporter],
            event_type=event_type,
            title=f"Incident {incident.incident_code}: {incident.status}",
            message=note,
            incident_id=incident.id,
        )

    db.commit()
    db.refresh(incident)

    await ws_manager.broadcast_public_map(
        {"type": "map_update", "action": "incident_updated", "incident_id": incident.id}
    )

    return IncidentOut(**serialize_incident(incident, admin_user))


@router.post("/{incident_id}/reanalyze", response_model=IncidentOut)
def reanalyze_incident(
    incident_id: int,
    request: Request,
    admin_user: User = Depends(require_roles("ADMIN")),
    db: Session = Depends(get_db),
):
    incident = (
        db.query(Incident)
        .options(
            joinedload(Incident.location),
            joinedload(Incident.media),
            joinedload(Incident.ai_analysis),
            joinedload(Incident.status_history),
        )
        .filter(Incident.id == incident_id)
        .first()
    )
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found.")

    orch = run_incident_pipeline(
        db=db,
        description=incident.description,
        category=incident.category,
        reporter_severity=incident.reporter_severity,
        language=incident.language,
        is_sos=incident.is_sos,
        latitude=incident.location.latitude if incident.location else None,
        longitude=incident.location.longitude if incident.location else None,
        accuracy_meters=incident.location.accuracy_meters if incident.location else None,
        location_source=incident.location.location_source if incident.location else "unknown",
        address_text=incident.location.address_text if incident.location else None,
    )

    if incident.ai_analysis:
        ai = incident.ai_analysis
        ai.status = orch.overall_ai_status
        ai.model_name = orch.model_name
        ai.summary = orch.coordination.incident_summary or orch.reporting.translated_english_summary
        ai.detected_category = orch.classification.detected_category
        ai.recommended_priority = orch.priority.recommended_priority
        ai.priority_reason = orch.priority.reason
        ai.confidence = orch.priority.confidence
        ai.deterministic_rules_triggered = orch.priority.deterministic_rules_triggered
        ai.recommended_resources = [r.model_dump() for r in orch.resources.resources]
        ai.coordination_brief = orch.coordination.model_dump()
        ai.raw_error = orch.raw_error

    incident.ai_recommended_priority = orch.priority.recommended_priority
    record_audit_log(
        db=db,
        actor=admin_user,
        action="ADMIN_AI_REANALYZE",
        target_type="incident",
        target_id=incident.incident_code,
        details={"ai_status": orch.overall_ai_status},
        request=request,
    )
    db.commit()
    db.refresh(incident)
    return IncidentOut(**serialize_incident(incident, admin_user))
