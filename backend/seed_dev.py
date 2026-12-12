"""Development-only database seed script for ResQVoice AI.
NEVER run in production; guarded by ENVIRONMENT check.
"""
from datetime import datetime, timezone

from app.config.settings import get_settings
from app.database.connection import Base, SessionLocal, engine
from app.database.models import (
    AIAnalysis,
    Incident,
    IncidentLocation,
    Resource,
    Responder,
    StatusHistory,
    User,
)
from app.middleware.authentication import hash_password


def run_seed() -> None:
    settings = get_settings()
    if settings.ENVIRONMENT.lower() == "production":
        raise RuntimeError("Refusing to seed demonstration data in production environment.")

    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        # 1. Demo Users (Development Only)
        demo_users = [
            ("citizen.demo@resqvoice.org", "Aarav Kulkarni (Demo Citizen)", "+91 98000 00001", "DemoCitizen@2026", "CITIZEN", "mr"),
            ("admin.demo@resqvoice.org", "Command Coordinator (Demo Admin)", "+91 98000 00002", "DemoAdmin@2026", "ADMIN", "en"),
            ("responder.demo@resqvoice.org", "Vikram Deshmukh (Demo Responder)", "+91 98000 00003", "DemoResponder@2026", "RESPONDER", "en"),
            ("responder2.demo@resqvoice.org", "Dr. Sneha Patil (Demo EMS)", "+91 98000 00004", "DemoResponder@2026", "RESPONDER", "mr"),
        ]
        user_map = {}
        for email, name, phone, pwd, role, lang in demo_users:
            u = db.query(User).filter(User.email == email).first()
            if not u:
                u = User(
                    email=email,
                    full_name=name,
                    phone=phone,
                    password_hash=hash_password(pwd),
                    role=role,
                    preferred_language=lang,
                    is_active=True,
                )
                db.add(u)
                db.flush()
            user_map[email] = u

        # 2. Responder Profiles
        responders_spec = [
            (
                user_map["responder.demo@resqvoice.org"].id,
                "RQV-FIRE-01",
                "Central Fire & Rescue Squad 1 (DEMO)",
                "Fire & Rescue",
                "Bhawani Peth Fire HQ",
                "Pune",
                18.5108,
                73.8672,
            ),
            (
                user_map["responder2.demo@resqvoice.org"].id,
                "RQV-EMS-12",
                "108 Trauma & Medical Unit 12 (DEMO)",
                "Medical / EMS",
                "Deccan Gymkhana EMS Post",
                "Pune",
                18.5158,
                73.8414,
            ),
        ]
        for uid, badge, unit, spec, station, city, lat, lon in responders_spec:
            if not db.query(Responder).filter(Responder.user_id == uid).first():
                db.add(
                    Responder(
                        user_id=uid,
                        badge_number=badge,
                        unit_name=unit,
                        specialization=spec,
                        station_name=station,
                        city=city,
                        latitude=lat,
                        longitude=lon,
                        availability_status="Available",
                        is_verified=True,
                    )
                )

        # 3. Verified Emergency Resources (clearly traceable sources)
        now = datetime.now(timezone.utc)
        resources_data = [
            ("Sassoon General Hospital & Trauma Centre", "Hospital", "Near Pune Railway Station", "Pune", "Maharashtra", 18.5246, 73.8732, "+91 20 2612 8000", "Level 1 Trauma Care, Emergency Casualty & Blood Bank.", "Maharashtra Public Health Department Directory"),
            ("108 Emergency Medical Ambulance Hub", "Ambulance", "Deccan Gymkhana, JM Road", "Pune", "Maharashtra", 18.5196, 73.8442, "108", "State emergency medical transport service.", "National Health Mission 108 Directory"),
            ("Central Fire Brigade Headquarters", "Fire Station", "Bhawani Peth", "Pune", "Maharashtra", 18.5105, 73.8669, "101 / +91 20 2645 1707", "Municipal Fire Brigade & Rescue Tenders.", "Pune Municipal Corporation Fire Dept"),
            ("Pune City Police Control Room", "Police Station", "Sadhu Vaswani Road, Camp", "Pune", "Maharashtra", 18.5231, 73.8778, "112 / 100", "24/7 Police Emergency Command & Traffic Control.", "Maharashtra State Police Directory"),
            ("Red Cross Emergency Relief Depot", "Relief Centre", "MG Road, Camp Area", "Pune", "Maharashtra", 18.5162, 73.8794, "+91 20 2634 5000", "Emergency dry rations, first aid & relief kits.", "Indian Red Cross Society Pune"),
            ("NDRF Flood Evacuation Staging Post", "Rescue Team", "Mula-Mutha Confluence, Sangamwadi", "Pune", "Maharashtra", 18.5335, 73.8648, "+91 11 2436 3260", "Flood water rescue & evacuation staging post (Demo Reference).", "NDMA / NDRF Public Contact Directory"),
            ("Kothrud Municipal Community Shelter", "Shelter", "Near Kothrud Stand", "Pune", "Maharashtra", 18.5074, 73.8077, "+91 20 2544 3290", "Temporary disaster relief shelter & drinking water.", "PMC Disaster Management Cell"),
        ]
        if db.query(Resource).count() == 0:
            for name, cat, addr, city, state, lat, lon, phone, desc, src in resources_data:
                db.add(
                    Resource(
                        name=name,
                        category=cat,
                        address=addr,
                        city=city,
                        state=state,
                        latitude=lat,
                        longitude=lon,
                        contact_phone=phone,
                        description=desc,
                        verification_status="Verified",
                        source_name=src,
                        last_verified_date=now,
                        is_demo=True,
                    )
                )

        # 4. Clearly Labeled Demonstration Incidents (Fire, Flood, Road Accident, Earthquake)
        demo_incidents = [
            (
                "RQV-2026-9001",
                "Fire / Wildfire",
                "[DEMO DATA] Commercial godown fire reported with heavy smoke near Timber Market.",
                "Critical",
                "High",
                "Verified",
                18.5089,
                73.8655,
                "Timber Market, Bhawani Peth, Pune",
            ),
            (
                "RQV-2026-9002",
                "Flood / Flash Flooding",
                "[DEMO DATA] Rapid waterlogging entering ground-floor homes near Mutha riverbank.",
                "High",
                "High",
                "Pending Verification",
                18.5142,
                73.8498,
                "Deccan Riverbank Road, Pune",
            ),
            (
                "RQV-2026-9003",
                "Severe Road Accident",
                "[DEMO DATA] Multi-vehicle collision blocking two lanes near Chandni Chowk overpass.",
                "High",
                "High",
                "Pending Verification",
                18.5082,
                73.7795,
                "Chandni Chowk Junction, Pune",
            ),
            (
                "RQV-2026-9004",
                "Earthquake / Building Collapse",
                "[DEMO DATA] Partial wall collapse in old unoccupied structure after tremor alert.",
                "Medium",
                "Medium",
                "Resolved",
                18.5191,
                73.8553,
                "Kasba Peth, Pune",
            ),
        ]
        citizen = user_map["citizen.demo@resqvoice.org"]
        admin = user_map["admin.demo@resqvoice.org"]

        for code, cat, desc, r_sev, ai_pri, st, lat, lon, addr in demo_incidents:
            if not db.query(Incident).filter(Incident.incident_code == code).first():
                inc = Incident(
                    incident_code=code,
                    reporter_id=citizen.id,
                    is_sos=False,
                    is_demo=True,
                    title=f"[DEMO] {cat}",
                    category=cat,
                    description=desc,
                    language="en",
                    input_mode="text",
                    reporter_severity=r_sev,
                    ai_recommended_priority=ai_pri,
                    approved_priority=r_sev if st in ("Verified", "Resolved") else None,
                    status=st,
                    verified_by_id=admin.id if st in ("Verified", "Resolved") else None,
                    verified_at=now if st in ("Verified", "Resolved") else None,
                    resolved_at=now if st == "Resolved" else None,
                )
                db.add(inc)
                db.flush()
                db.add(
                    IncidentLocation(
                        incident_id=inc.id,
                        latitude=lat,
                        longitude=lon,
                        accuracy_meters=15.0,
                        location_source="manual",
                        address_text=addr,
                        city="Pune",
                        state="Maharashtra",
                        country="India",
                        is_coordinate_valid=True,
                    )
                )
                db.add(
                    AIAnalysis(
                        incident_id=inc.id,
                        status="unavailable",
                        summary="Demonstration seed record (not generated by live Gemini API).",
                        recommended_priority=ai_pri,
                        priority_reason="Demonstration seed priority for development testing.",
                        deterministic_rules_triggered=["DEMO_SEED_RECORD"],
                    )
                )
                db.add(
                    StatusHistory(
                        incident_id=inc.id,
                        changed_by_id=citizen.id,
                        old_status=None,
                        new_status=st,
                        note="Seeded demonstration record (DEV ONLY).",
                    )
                )

        db.commit()
        print("Development seed completed successfully.")
    finally:
        db.close()


if __name__ == "__main__":
    run_seed()
