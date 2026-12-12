from collections import Counter
from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session, joinedload

from app.database.connection import get_db
from app.database.models import Assignment, AuditLog, Incident, Responder, User
from app.middleware.authorization import require_roles


router = APIRouter(prefix="/api/analytics", tags=["Analytics"])


@router.get("/summary")
def get_analytics_summary(db: Session = Depends(get_db)):
    incidents = db.query(Incident).all()
    active_statuses = {"VERIFIED", "ASSIGNED", "ACCEPTED", "RESPONDING", "ON_SCENE", "ASSIGNMENT_DECLINED"}
    pending_statuses = {"SUBMITTED", "PENDING_AI_ANALYSIS", "PENDING_VERIFICATION", "NEEDS_CLARIFICATION"}

    total_incidents = len(incidents)
    active_incidents = sum(1 for i in incidents if i.status in active_statuses)
    pending_verification = sum(1 for i in incidents if i.status in pending_statuses)
    verified_incidents = sum(1 for i in incidents if i.status == "VERIFIED")
    resolved_incidents = sum(1 for i in incidents if i.status in ("RESOLVED", "CLOSED"))
    closed_incidents = sum(1 for i in incidents if i.status == "CLOSED")
    sos_count = sum(1 for i in incidents if i.is_sos)

    def effective_priority(inc: Incident) -> str:
        return inc.approved_priority or inc.ai_recommended_priority or inc.reporter_severity

    critical_alerts = sum(
        1
        for i in incidents
        if effective_priority(i) == "Critical" and i.status not in ("RESOLVED", "CLOSED", "REJECTED", "CANCELLED")
    )

    assigned_responders = (
        db.query(Assignment.responder_id)
        .filter(Assignment.status.in_(["Pending", "Accepted", "Responding", "On Scene"]))
        .distinct()
        .count()
    )
    verified_responders_total = db.query(Responder).filter(Responder.is_verified.is_(True)).count()

    cat_counts = Counter(i.category for i in incidents)
    sev_counts = Counter(effective_priority(i) for i in incidents)
    status_counts = Counter(i.status for i in incidents)

    # Real response performance metrics from DB timestamps
    verify_mins = []
    resolve_mins = []
    for i in incidents:
        if i.created_at and i.verified_at:
            c = i.created_at.replace(tzinfo=timezone.utc) if i.created_at.tzinfo is None else i.created_at
            v = i.verified_at.replace(tzinfo=timezone.utc) if i.verified_at.tzinfo is None else i.verified_at
            verify_mins.append(max(0.0, (v - c).total_seconds() / 60.0))
        if i.created_at and i.resolved_at:
            c = i.created_at.replace(tzinfo=timezone.utc) if i.created_at.tzinfo is None else i.created_at
            r = i.resolved_at.replace(tzinfo=timezone.utc) if i.resolved_at.tzinfo is None else i.resolved_at
            resolve_mins.append(max(0.0, (r - c).total_seconds() / 60.0))

    avg_verify_min = round(sum(verify_mins) / len(verify_mins), 1) if verify_mins else None
    avg_resolve_min = round(sum(resolve_mins) / len(resolve_mins), 1) if resolve_mins else None

    # Daily trends (last 7 days)
    today = datetime.now(timezone.utc).date()
    daily_buckets = {(today - timedelta(days=offset)).isoformat(): 0 for offset in range(6, -1, -1)}
    daily_resolved = {(today - timedelta(days=offset)).isoformat(): 0 for offset in range(6, -1, -1)}
    for inc in incidents:
        if inc.created_at:
            d = inc.created_at.date().isoformat()
            if d in daily_buckets:
                daily_buckets[d] += 1
        if inc.resolved_at:
            rd = inc.resolved_at.date().isoformat()
            if rd in daily_resolved:
                daily_resolved[rd] += 1

    daily_trends = [
        {"date": day, "reported": daily_buckets[day], "resolved": daily_resolved[day]}
        for day in daily_buckets
    ]

    response_progress = [
        {"stage": "Pending Review", "count": pending_verification},
        {"stage": "Verified", "count": status_counts.get("VERIFIED", 0)},
        {"stage": "Assigned/Accepted", "count": status_counts.get("ASSIGNED", 0) + status_counts.get("ACCEPTED", 0)},
        {"stage": "Responding", "count": status_counts.get("RESPONDING", 0)},
        {"stage": "On Scene", "count": status_counts.get("ON_SCENE", 0)},
        {"stage": "Resolved/Closed", "count": resolved_incidents},
    ]

    return {
        "kpis": {
            "total_incidents": total_incidents,
            "active_incidents": active_incidents,
            "verified_incidents": verified_incidents,
            "critical_alerts": critical_alerts,
            "pending_verification": pending_verification,
            "assigned_responders": assigned_responders,
            "verified_responders_total": verified_responders_total,
            "resolved_incidents": resolved_incidents,
            "closed_incidents": closed_incidents,
            "sos_count": sos_count,
            "resolution_rate_pct": round((resolved_incidents / total_incidents) * 100, 1) if total_incidents else 0.0,
            "avg_verification_minutes": avg_verify_min,
            "avg_resolution_minutes": avg_resolve_min,
        },
        "by_category": [{"category": k, "count": v} for k, v in cat_counts.items()],
        "by_severity": [
            {"name": level, "value": sev_counts.get(level, 0)}
            for level in ["Critical", "High", "Medium", "Low", "Unassessed"]
        ],
        "by_status": [{"status": k, "count": v} for k, v in status_counts.items()],
        "daily_trends": daily_trends,
        "response_progress": response_progress,
    }


@router.get("/audit-logs")
def get_audit_logs(
    page: int = Query(1, ge=1),
    page_size: int = Query(25, ge=1, le=100),
    admin_user: User = Depends(require_roles("ADMIN")),
    db: Session = Depends(get_db),
):
    q = db.query(AuditLog).options(joinedload(AuditLog.actor)).order_by(AuditLog.created_at.desc())
    total = q.count()
    rows = q.offset((page - 1) * page_size).limit(page_size).all()
    return {
        "total": total,
        "page": page,
        "page_size": page_size,
        "items": [
            {
                "id": r.id,
                "actor_email": r.actor.email if r.actor else "System",
                "actor_role": r.actor_role,
                "action": r.action,
                "target_type": r.target_type,
                "target_id": r.target_id,
                "details": r.details,
                "ip_address": r.ip_address,
                "created_at": r.created_at,
            }
            for r in rows
        ],
    }
