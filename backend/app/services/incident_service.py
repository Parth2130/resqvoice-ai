from datetime import datetime, timedelta, timezone
from typing import List, Optional, Tuple

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.agents.agent_orchestrator import run_incident_pipeline
from app.agents.schemas import OrchestratorResult
from app.database.models import (
    AIAnalysis,
    Incident,
    IncidentDuplicate,
    IncidentLocation,
    IncidentMedia,
    StatusHistory,
    User,
)
from app.services.notification_service import notify_users, ws_manager
from app.services.storage_service import save_media_bytes
from app.utils.logging import logger
from app.utils.validation import haversine_km, is_valid_transition, validate_coordinates


def generate_incident_code(db: Session) -> str:
    year = datetime.now(timezone.utc).year
    prefix = f"RQ-{year}-"
    existing = (
        db.query(Incident.incident_code)
        .filter(Incident.incident_code.like(f"{prefix}%"))
        .order_by(Incident.id.desc())
        .first()
    )
    next_num = 1
    if existing and existing[0]:
        try:
            next_num = int(existing[0].split("-")[-1]) + 1
        except ValueError:
            next_num = db.query(Incident).count() + 1
    return f"{prefix}{next_num:05d}"


def generate_assignment_code(db: Session) -> str:
    year = datetime.now(timezone.utc).year
    prefix = f"ASN-{year}-"
    count = db.query(Incident).count()
    from app.database.models import Assignment
    existing = (
        db.query(Assignment.assignment_code)
        .filter(Assignment.assignment_code.like(f"{prefix}%"))
        .order_by(Assignment.id.desc())
        .first()
    )
    next_num = 1
    if existing and existing[0]:
        try:
            next_num = int(existing[0].split("-")[-1]) + 1
        except ValueError:
            next_num = count + 1
    return f"{prefix}{next_num:05d}"


def transition_incident_status(
    db: Session,
    incident: Incident,
    new_status: str,
    changed_by_id: Optional[int],
    note: str,
) -> None:
    old_status = incident.status
    if not is_valid_transition(old_status, new_status):
        raise HTTPException(
            status_code=400,
            detail=f"Invalid incident status transition from '{old_status}' to '{new_status}'.",
        )
    incident.status = new_status
    db.add(
        StatusHistory(
            incident_id=incident.id,
            changed_by_id=changed_by_id,
            old_status=old_status,
            new_status=new_status,
            note=note,
        )
    )


def detect_potential_duplicates(
    db: Session,
    category: str,
    description: str,
    latitude: Optional[float],
    longitude: Optional[float],
    exclude_id: Optional[int] = None,
) -> List[Tuple[Incident, float, dict]]:
    cutoff = datetime.now(timezone.utc) - timedelta(hours=12)
    q = (
        db.query(Incident)
        .filter(Incident.created_at >= cutoff)
        .filter(Incident.status.notin_(["REJECTED", "CANCELLED", "CLOSED"]))
    )
    if exclude_id is not None:
        q = q.filter(Incident.id != exclude_id)

    candidates = q.all()
    if not candidates:
        return []

    desc_tokens = {w for w in (description or "").lower().split() if len(w) > 3}
    matches: List[Tuple[Incident, float, dict]] = []
    now = datetime.now(timezone.utc)

    for cand in candidates:
        score = 0.0
        cat_match = cand.category == category
        if cat_match:
            score += 0.25

        dist_km: Optional[float] = None
        if (
            latitude is not None
            and longitude is not None
            and cand.location
            and cand.location.latitude is not None
            and cand.location.longitude is not None
        ):
            dist_km = round(haversine_km(latitude, longitude, cand.location.latitude, cand.location.longitude), 2)
            if dist_km <= 1.5:
                score += 0.55
            elif dist_km <= 4.0:
                score += 0.30

        cand_tokens = {w for w in (cand.description or "").lower().split() if len(w) > 3}
        text_sim = 0.0
        if desc_tokens and cand_tokens:
            text_sim = round(len(desc_tokens & cand_tokens) / max(len(desc_tokens | cand_tokens), 1), 2)
            score += text_sim * 0.45

        cand_created = cand.created_at
        if cand_created.tzinfo is None:
            cand_created = cand_created.replace(tzinfo=timezone.utc)
        time_diff_mins = round(abs((now - cand_created).total_seconds()) / 60.0, 1)
        if time_diff_mins <= 60:
            score += 0.10

        if score >= 0.55:
            final_score = round(min(score, 0.99), 2)
            signals = {
                "category_match": cat_match,
                "distance_km": dist_km,
                "text_similarity": text_sim,
                "time_diff_minutes": time_diff_mins,
            }
            matches.append((cand, final_score, signals))

    matches.sort(key=lambda x: x[1], reverse=True)
    return matches[:3]


def apply_orchestrator_to_db(
    db: Session,
    incident: Incident,
    orch: OrchestratorResult,
    audio_media_record: Optional[IncidentMedia] = None,
) -> AIAnalysis:
    if audio_media_record and orch.reporting.audio_transcript:
        audio_media_record.transcript = orch.reporting.audio_transcript

    incident.ai_recommended_priority = orch.priority.recommended_priority or "Unassessed"

    if incident.location:
        loc = incident.location
        loc.latitude = orch.location.latitude
        loc.longitude = orch.location.longitude
        loc.accuracy_meters = orch.location.accuracy_meters
        loc.location_source = orch.location.location_source
        loc.address_text = orch.location.resolved_address
        loc.city = orch.location.city
        loc.state = orch.location.state
        loc.country = orch.location.country
        loc.is_coordinate_valid = orch.location.is_coordinate_valid
    else:
        loc = IncidentLocation(
            incident_id=incident.id,
            latitude=orch.location.latitude,
            longitude=orch.location.longitude,
            accuracy_meters=orch.location.accuracy_meters,
            location_source=orch.location.location_source,
            address_text=orch.location.resolved_address,
            city=orch.location.city,
            state=orch.location.state,
            country=orch.location.country,
            is_coordinate_valid=orch.location.is_coordinate_valid,
        )
        db.add(loc)

    ai_row = incident.ai_analysis or AIAnalysis(incident_id=incident.id)
    ai_row.status = orch.overall_ai_status
    ai_row.is_demo_fallback = orch.is_demo_fallback
    ai_row.model_name = orch.model_name
    ai_row.processing_time_ms = orch.processing_time_ms
    ai_row.summary = orch.coordination.incident_summary or orch.reporting.translated_english_summary
    ai_row.detected_category = orch.classification.detected_category
    ai_row.extracted_facts = {
        **orch.classification.extracted_facts,
        "translated_english_summary": orch.reporting.translated_english_summary,
        "audio_transcript": orch.reporting.audio_transcript,
        "image_observations": orch.reporting.image_observations,
        "follow_up_questions": orch.reporting.follow_up_questions,
    }
    ai_row.visible_hazards = orch.classification.visible_hazards
    ai_row.people_affected = orch.classification.people_affected
    ai_row.missing_information = orch.priority.missing_information or orch.reporting.missing_information
    ai_row.recommended_priority = orch.priority.recommended_priority or "Unassessed"
    ai_row.priority_reason = orch.priority.reason
    ai_row.confidence = orch.priority.confidence
    ai_row.deterministic_rules_triggered = orch.priority.deterministic_rules_triggered
    ai_row.location_assessment = orch.location.model_dump()
    ai_row.recommended_resources = [r.model_dump() for r in orch.resources.resources]
    ai_row.coordination_brief = orch.coordination.model_dump()
    ai_row.raw_error = orch.raw_error
    if incident.ai_analysis is None:
        db.add(ai_row)
    return ai_row


async def create_and_process_incident(
    db: Session,
    reporter: User,
    category: str,
    description: str,
    reporter_severity: str,
    language: str,
    input_mode: str,
    is_sos: bool,
    latitude: Optional[float],
    longitude: Optional[float],
    accuracy_meters: Optional[float],
    location_source: str,
    address_text: Optional[str],
    contact_phone: Optional[str],
    people_affected_reported: Optional[int] = None,
    location_timestamp: Optional[datetime] = None,
    image_uploads: Optional[List[Tuple[bytes, str, str]]] = None,
    audio_upload: Optional[Tuple[bytes, str, str]] = None,
) -> Incident:
    code = generate_incident_code(db)
    is_coord_valid, _ = validate_coordinates(latitude, longitude)

    title_prefix = "SOS Distress: " if is_sos else ""
    short_title = f"{title_prefix}{category}"

    # STEP 1: Persist report first with SUBMITTED status BEFORE any AI execution
    incident = Incident(
        incident_code=code,
        reporter_id=reporter.id,
        is_sos=is_sos,
        is_demo=False,
        title=short_title,
        category=category,
        description=description,
        language=language,
        input_mode=input_mode,
        reporter_severity=reporter_severity,
        people_affected_reported=people_affected_reported,
        status="SUBMITTED",
        contact_phone=contact_phone or reporter.phone,
    )
    db.add(incident)
    db.flush()

    db.add(
        StatusHistory(
            incident_id=incident.id,
            changed_by_id=reporter.id,
            old_status=None,
            new_status="SUBMITTED",
            note="SOS distress report submitted." if is_sos else "Citizen emergency report submitted.",
        )
    )

    loc = IncidentLocation(
        incident_id=incident.id,
        latitude=latitude if is_coord_valid else None,
        longitude=longitude if is_coord_valid else None,
        accuracy_meters=accuracy_meters,
        location_timestamp=location_timestamp or (datetime.now(timezone.utc) if is_coord_valid else None),
        location_source=location_source if is_coord_valid else ("manual" if address_text else "unknown"),
        address_text=address_text,
        is_coordinate_valid=is_coord_valid,
    )
    db.add(loc)

    # Save media securely
    image_parts_for_ai: List[Tuple[bytes, str]] = []
    for raw, mime, fname in (image_uploads or []):
        provider, path = save_media_bytes(raw, fname, mime, code)
        db.add(
            IncidentMedia(
                incident_id=incident.id,
                media_type="image",
                file_name=fname,
                mime_type=mime,
                file_size_bytes=len(raw),
                storage_provider=provider,
                storage_path=path,
            )
        )
        image_parts_for_ai.append((raw, mime))

    audio_part_for_ai: Optional[Tuple[bytes, str]] = None
    audio_media_record: Optional[IncidentMedia] = None
    if audio_upload:
        a_raw, a_mime, a_fname = audio_upload
        provider, path = save_media_bytes(a_raw, a_fname, a_mime, code)
        audio_media_record = IncidentMedia(
            incident_id=incident.id,
            media_type="audio",
            file_name=a_fname,
            mime_type=a_mime,
            file_size_bytes=len(a_raw),
            storage_provider=provider,
            storage_path=path,
        )
        db.add(audio_media_record)
        audio_part_for_ai = (a_raw, a_mime)

    # Transition SUBMITTED -> PENDING_AI_ANALYSIS and commit immediately so report is never lost
    transition_incident_status(
        db=db,
        incident=incident,
        new_status="PENDING_AI_ANALYSIS",
        changed_by_id=reporter.id,
        note="Report saved in database; initiating 6-agent AI analysis.",
    )
    db.commit()
    db.refresh(incident)

    # STEP 2: Duplicate detection (flags for human review, never auto-deletes)
    dup_matches = detect_potential_duplicates(
        db=db,
        category=category,
        description=description,
        latitude=latitude if is_coord_valid else None,
        longitude=longitude if is_coord_valid else None,
        exclude_id=incident.id,
    )
    if dup_matches:
        top_cand, top_score, _ = dup_matches[0]
        incident.duplicate_of_id = top_cand.id
        incident.duplicate_score = top_score
        for cand, score, signals in dup_matches:
            db.add(
                IncidentDuplicate(
                    incident_id=incident.id,
                    candidate_incident_id=cand.id,
                    similarity_score=score,
                    signals=signals,
                    decision_status="FLAGGED",
                )
            )

    # STEP 3: Run 6-Agent AI + Location + Resource Orchestrator (fault-tolerant)
    try:
        orch = run_incident_pipeline(
            db=db,
            description=description,
            category=category,
            reporter_severity=reporter_severity,
            language=language,
            is_sos=is_sos,
            latitude=latitude,
            longitude=longitude,
            accuracy_meters=accuracy_meters,
            location_source=location_source,
            address_text=address_text,
            people_affected_reported=people_affected_reported,
            image_parts=image_parts_for_ai,
            audio_part=audio_part_for_ai,
        )
        apply_orchestrator_to_db(db, incident, orch, audio_media_record)
        ai_note = (
            f"AI analysis finished ({orch.overall_ai_status}). Moved to human verification queue."
        )
        recommended_prio = orch.priority.recommended_priority
    except Exception as exc:
        logger.exception("AI pipeline crashed unexpectedly for %s: %s", code, exc)
        incident.ai_recommended_priority = "Unassessed"
        db.add(
            AIAnalysis(
                incident_id=incident.id,
                status="error",
                is_demo_fallback=False,
                recommended_priority="Unassessed",
                raw_error=f"AI orchestrator error: {exc}",
            )
        )
        ai_note = "AI analysis unavailable; report preserved and routed directly for human verification."
        recommended_prio = "Unassessed"

    transition_incident_status(
        db=db,
        incident=incident,
        new_status="PENDING_VERIFICATION",
        changed_by_id=reporter.id,
        note=ai_note,
    )
    db.commit()
    db.refresh(incident)

    # STEP 4: Notify Citizen (confirmation) and Admins (new incident / critical / duplicate)
    await notify_users(
        db=db,
        users=[reporter],
        event_type="report_submitted",
        title=f"Report Submitted: {incident.incident_code}",
        message=f"Your {incident.category} report has been recorded and is awaiting administrator verification.",
        incident_id=incident.id,
    )

    admins = db.query(User).filter(User.role == "ADMIN", User.is_active.is_(True)).all()
    is_critical = is_sos or reporter_severity == "Critical" or recommended_prio == "Critical"
    event_type = "critical_alert" if is_critical else "new_incident"
    await notify_users(
        db=db,
        users=admins,
        event_type=event_type,
        title=f"{'CRITICAL / SOS: ' if is_critical else 'New Report: '}{incident.incident_code}",
        message=f"{incident.category} reported ({incident.reporter_severity} severity). Awaiting verification.",
        incident_id=incident.id,
        extra_payload={"incident_code": incident.incident_code, "category": incident.category},
    )
    if dup_matches:
        await notify_users(
            db=db,
            users=admins,
            event_type="duplicate_detected",
            title=f"Possible Duplicate Flagged: {incident.incident_code}",
            message=f"Matches {dup_matches[0][0].incident_code} (score {dup_matches[0][1]}). Requires human decision.",
            incident_id=incident.id,
        )
    db.commit()

    await ws_manager.broadcast_public_map(
        {
            "type": "map_update",
            "action": "incident_created",
            "incident_id": incident.id,
            "incident_code": incident.incident_code,
        }
    )

    return incident


def serialize_incident(incident: Incident, viewer: Optional[User]) -> dict:
    is_admin_or_reporter = bool(
        viewer and (viewer.role == "ADMIN" or viewer.id == incident.reporter_id)
    )
    is_assigned_responder = bool(
        viewer
        and viewer.role == "RESPONDER"
        and any(a.responder and a.responder.user_id == viewer.id for a in incident.assignments)
    )
    is_privileged = is_admin_or_reporter or is_assigned_responder

    dup_flags = []
    if viewer and viewer.role == "ADMIN":
        for d in incident.duplicate_flags:
            cand = d.candidate_incident
            dup_flags.append(
                {
                    "id": d.id,
                    "incident_id": d.incident_id,
                    "incident_code": incident.incident_code,
                    "candidate_incident_id": d.candidate_incident_id,
                    "candidate_incident_code": cand.incident_code if cand else None,
                    "candidate_category": cand.category if cand else None,
                    "candidate_description": cand.description if cand else None,
                    "candidate_status": cand.status if cand else None,
                    "similarity_score": d.similarity_score,
                    "signals": d.signals,
                    "decision_status": d.decision_status,
                    "reviewed_by_id": d.reviewed_by_id,
                    "decision_note": d.decision_note,
                    "created_at": d.created_at,
                    "updated_at": d.updated_at,
                }
            )

    reviews_list = []
    if is_privileged:
        for r in incident.reviews:
            reviews_list.append(
                {
                    "id": r.id,
                    "incident_id": r.incident_id,
                    "reviewer_id": r.reviewer_id,
                    "reviewer_name": r.reviewer.full_name if r.reviewer else "Admin",
                    "action": r.action,
                    "old_status": r.old_status,
                    "new_status": r.new_status,
                    "approved_priority": r.approved_priority,
                    "reason": r.reason,
                    "notes": r.notes,
                    "created_at": r.created_at,
                }
            )

    data = {
        "id": incident.id,
        "incident_code": incident.incident_code,
        "reporter_id": incident.reporter_id,
        "is_sos": incident.is_sos,
        "is_demo": incident.is_demo,
        "title": incident.title,
        "category": incident.category,
        "description": incident.description,
        "language": incident.language,
        "input_mode": incident.input_mode,
        "reporter_severity": incident.reporter_severity,
        "people_affected_reported": incident.people_affected_reported,
        "ai_recommended_priority": incident.ai_recommended_priority,
        "approved_priority": incident.approved_priority,
        "status": incident.status,
        "rejection_reason": incident.rejection_reason,
        "admin_notes": incident.admin_notes if is_privileged else None,
        "clarification_request": incident.clarification_request,
        "citizen_clarification_reply": incident.citizen_clarification_reply,
        "duplicate_of_id": incident.duplicate_of_id,
        "duplicate_score": incident.duplicate_score,
        "verified_at": incident.verified_at,
        "resolved_at": incident.resolved_at,
        "closed_at": incident.closed_at,
        "created_at": incident.created_at,
        "updated_at": incident.updated_at,
        "location": incident.location,
        "media": incident.media if is_privileged else [],
        "ai_analysis": incident.ai_analysis,
        "status_history": incident.status_history,
        "reviews": reviews_list,
        "duplicate_flags": dup_flags,
        # Personal citizen details restricted strictly to Admin or the Citizen themselves
        "contact_phone": incident.contact_phone if is_admin_or_reporter else None,
        "reporter_name": incident.reporter.full_name if (is_admin_or_reporter and incident.reporter) else None,
    }
    return data
