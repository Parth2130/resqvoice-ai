from datetime import datetime, timedelta, timezone
from typing import List, Optional, Tuple

from sqlalchemy.orm import Session

from app.agents.agent_orchestrator import run_incident_pipeline
from app.database.models import (
    AIAnalysis,
    Incident,
    IncidentLocation,
    IncidentMedia,
    StatusHistory,
    User,
)
from app.services.notification_service import notify_users, ws_manager
from app.services.storage_service import save_media_bytes
from app.utils.validation import haversine_km, validate_coordinates


def generate_incident_code(db: Session) -> str:
    year = datetime.now(timezone.utc).year
    prefix = f"RQV-{year}-"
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
    return f"{prefix}{next_num:04d}"


def detect_potential_duplicate(
    db: Session,
    category: str,
    description: str,
    latitude: Optional[float],
    longitude: Optional[float],
) -> Tuple[Optional[int], Optional[float]]:
    cutoff = datetime.now(timezone.utc) - timedelta(hours=6)
    candidates = (
        db.query(Incident)
        .filter(Incident.created_at >= cutoff)
        .filter(Incident.status != "Rejected")
        .filter(Incident.category == category)
        .all()
    )
    if not candidates:
        return None, None

    desc_tokens = {w for w in description.lower().split() if len(w) > 3}
    best_id: Optional[int] = None
    best_score: float = 0.0

    for cand in candidates:
        score = 0.0
        if (
            latitude is not None
            and longitude is not None
            and cand.location
            and cand.location.latitude is not None
            and cand.location.longitude is not None
        ):
            dist = haversine_km(latitude, longitude, cand.location.latitude, cand.location.longitude)
            if dist <= 1.5:
                score += 0.65
            elif dist <= 4.0:
                score += 0.35

        cand_tokens = {w for w in cand.description.lower().split() if len(w) > 3}
        if desc_tokens and cand_tokens:
            overlap = len(desc_tokens & cand_tokens) / max(len(desc_tokens | cand_tokens), 1)
            score += overlap * 0.5

        if score >= 0.55 and score > best_score:
            best_score = round(min(score, 0.99), 2)
            best_id = cand.id

    return best_id, best_score if best_id else None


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
    image_uploads: Optional[List[Tuple[bytes, str, str]]] = None,
    audio_upload: Optional[Tuple[bytes, str, str]] = None,
) -> Incident:
    code = generate_incident_code(db)
    is_coord_valid, _ = validate_coordinates(latitude, longitude)

    dup_id, dup_score = detect_potential_duplicate(
        db=db,
        category=category,
        description=description,
        latitude=latitude if is_coord_valid else None,
        longitude=longitude if is_coord_valid else None,
    )

    title_prefix = "SOS Distress: " if is_sos else ""
    short_title = f"{title_prefix}{category}"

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
        status="Pending Verification",
        contact_phone=contact_phone or reporter.phone,
        duplicate_of_id=dup_id,
        duplicate_score=dup_score,
    )
    db.add(incident)
    db.flush()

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

    # Run 6-Agent AI + Location + Resource Orchestrator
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
        image_parts=image_parts_for_ai,
        audio_part=audio_part_for_ai,
    )

    if audio_media_record and orch.reporting.audio_transcript:
        audio_media_record.transcript = orch.reporting.audio_transcript

    incident.ai_recommended_priority = orch.priority.recommended_priority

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

    ai_row = AIAnalysis(
        incident_id=incident.id,
        status=orch.overall_ai_status,
        model_name=orch.model_name,
        summary=orch.coordination.incident_summary or orch.reporting.translated_english_summary,
        detected_category=orch.classification.detected_category,
        extracted_facts={
            **orch.classification.extracted_facts,
            "translated_english_summary": orch.reporting.translated_english_summary,
            "audio_transcript": orch.reporting.audio_transcript,
            "image_observations": orch.reporting.image_observations,
            "follow_up_questions": orch.reporting.follow_up_questions,
        },
        visible_hazards=orch.classification.visible_hazards,
        people_affected=orch.classification.people_affected,
        missing_information=orch.priority.missing_information or orch.reporting.missing_information,
        recommended_priority=orch.priority.recommended_priority,
        priority_reason=orch.priority.reason,
        confidence=orch.priority.confidence,
        deterministic_rules_triggered=orch.priority.deterministic_rules_triggered,
        location_assessment=orch.location.model_dump(),
        recommended_resources=[r.model_dump() for r in orch.resources.resources],
        coordination_brief=orch.coordination.model_dump(),
        raw_error=orch.raw_error,
    )
    db.add(ai_row)

    db.add(
        StatusHistory(
            incident_id=incident.id,
            changed_by_id=reporter.id,
            old_status=None,
            new_status="Pending Verification",
            note="SOS distress report submitted." if is_sos else "Citizen emergency report submitted.",
        )
    )
    db.commit()
    db.refresh(incident)

    # Notify Admins (and broadcast map refresh)
    admins = db.query(User).filter(User.role == "ADMIN", User.is_active.is_(True)).all()
    is_critical = is_sos or reporter_severity == "Critical" or orch.priority.recommended_priority == "Critical"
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
    is_privileged = bool(
        viewer
        and (
            viewer.role == "ADMIN"
            or viewer.id == incident.reporter_id
            or (
                viewer.role == "RESPONDER"
                and any(a.responder and a.responder.user_id == viewer.id for a in incident.assignments)
            )
        )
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
        "ai_recommended_priority": incident.ai_recommended_priority,
        "approved_priority": incident.approved_priority,
        "status": incident.status,
        "rejection_reason": incident.rejection_reason,
        "admin_notes": incident.admin_notes if is_privileged else None,
        "duplicate_of_id": incident.duplicate_of_id,
        "duplicate_score": incident.duplicate_score,
        "verified_at": incident.verified_at,
        "resolved_at": incident.resolved_at,
        "created_at": incident.created_at,
        "updated_at": incident.updated_at,
        "location": incident.location,
        "media": incident.media if is_privileged else [],
        "ai_analysis": incident.ai_analysis,
        "status_history": incident.status_history,
        "contact_phone": incident.contact_phone if is_privileged else None,
        "reporter_name": incident.reporter.full_name if (is_privileged and incident.reporter) else None,
    }
    return data
