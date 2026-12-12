import io
from pathlib import Path
from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient
from PIL import Image
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.agents.schemas import (
    ClassificationAgentOutput,
    CoordinationAgentOutput,
    LocationAgentOutput,
    OrchestratorResult,
    PriorityAgentOutput,
    ReportingAgentOutput,
    ResourceAgentOutput,
)
from app.database.connection import Base, get_db
from app.database.models import Resource, Responder, User
from app.main import app
from app.middleware.authentication import hash_password
from app.middleware.authorization import rate_limiter


TEST_DB_PATH = Path("./test_resqvoice.db")
TEST_ENGINE = create_engine(
    f"sqlite:///{TEST_DB_PATH}",
    connect_args={"check_same_thread": False},
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=TEST_ENGINE)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


@pytest.fixture(autouse=True)
def setup_test_db():
    Base.metadata.drop_all(bind=TEST_ENGINE)
    Base.metadata.create_all(bind=TEST_ENGINE)
    rate_limiter.reset()
    app.dependency_overrides[get_db] = override_get_db

    db = TestingSessionLocal()
    admin = User(
        email="admin@resqvoice.org",
        full_name="Test Admin",
        phone="+91 9000000001",
        password_hash=hash_password("AdminPass123"),
        role="ADMIN",
        preferred_language="en",
    )
    resp_user = User(
        email="responder@resqvoice.org",
        full_name="Test Responder",
        phone="+91 9000000002",
        password_hash=hash_password("RespPass123"),
        role="RESPONDER",
        preferred_language="en",
    )
    db.add_all([admin, resp_user])
    db.flush()

    responder = Responder(
        user_id=resp_user.id,
        badge_number="TEST-RES-01",
        unit_name="Pune Flood Rescue Unit",
        specialization="Flood & Water Rescue",
        station_name="Central Station",
        city="Pune",
        latitude=18.5204,
        longitude=73.8567,
        availability_status="Available",
        is_verified=True,
    )
    db.add(responder)
    db.add(
        Resource(
            name="Sassoon Hospital",
            category="Hospital",
            address="Station Road",
            city="Pune",
            state="Maharashtra",
            latitude=18.5246,
            longitude=73.8732,
            contact_phone="+91 20 2612 8000",
            verification_status="Verified",
            source_name="State Health Directory",
            is_demo=False,
        )
    )
    db.commit()
    db.close()

    yield

    app.dependency_overrides.clear()
    TEST_ENGINE.dispose()
    if TEST_DB_PATH.exists():
        TEST_DB_PATH.unlink()


def make_test_png_bytes() -> bytes:
    buf = io.BytesIO()
    img = Image.new("RGB", (32, 32), color=(82, 120, 232))
    img.save(buf, format="PNG")
    return buf.getvalue()


def test_complete_marathi_end_to_end_workflow():
    client = TestClient(app)

    # 1. Citizen registers
    reg = client.post(
        "/api/auth/register",
        json={
            "email": "marathi.citizen@resqvoice.org",
            "full_name": "Rohan Joshi",
            "password": "CitizenPassword1",
            "phone": "+91 9822001122",
            "preferred_language": "mr",
            "role": "CITIZEN",
        },
    )
    assert reg.status_code == 201, reg.text

    # 2. Citizen logs in
    login = client.post(
        "/api/auth/login",
        json={"email": "marathi.citizen@resqvoice.org", "password": "CitizenPassword1"},
    )
    assert login.status_code == 200
    citizen_token = login.json()["access_token"]
    citizen_headers = {"Authorization": f"Bearer {citizen_token}"}

    # 3-6. Citizen submits Marathi voice + image + GPS report with Gemini pipeline mocked cleanly
    mock_orch = OrchestratorResult(
        overall_ai_status="completed",
        model_name="gemini-2.5-flash",
        reporting=ReportingAgentOutput(
            status="completed",
            language_detected="mr",
            translated_english_summary="Severe flooding near Mutha river; 4 residents stranded on ground floor.",
            audio_transcript="मुठा नदीजवळ घरात पाणी शिरले आहे, चार लोक अडकले आहेत.",
            image_observations=["Waterlogged street visible; image alone does not verify location."],
            missing_information=["Exact house number"],
        ),
        classification=ClassificationAgentOutput(
            status="completed",
            detected_category="Flood / Flash Flooding",
            concise_description="Flash flooding trapping 4 residents near Mutha river.",
            people_affected="4",
            visible_hazards=["Rising floodwater", "Submerged access road"],
            extracted_location_clues="Mutha riverbank",
        ),
        priority=PriorityAgentOutput(
            status="completed",
            recommended_priority="Critical",
            reason="People stranded in rising floodwater.",
            extracted_evidence=["4 residents trapped"],
            missing_information=["Exact house number"],
            confidence=0.88,
            deterministic_rules_triggered=["RULE_LIFE_SAFETY_KEYWORD"],
        ),
        location=LocationAgentOutput(
            is_coordinate_valid=True,
            completeness="Complete",
            latitude=18.5142,
            longitude=73.8498,
            accuracy_meters=12.0,
            location_source="gps",
            resolved_address="Deccan Riverbank Road, Pune",
            city="Pune",
            state="Maharashtra",
            country="India",
        ),
        resources=ResourceAgentOutput(matched_categories=["Hospital"], resources=[]),
        coordination=CoordinationAgentOutput(
            status="completed",
            incident_summary="4 stranded in flash flood; recommend Pune Flood Rescue Unit.",
            recommended_actions=["Verify exact building number", "Assign water rescue team"],
            assignment_draft_note="Deploy Flood Rescue Unit upon admin approval.",
            requires_human_approval=True,
        ),
    )

    with patch("app.services.incident_service.run_incident_pipeline", return_value=mock_orch):
        sub = client.post(
            "/api/incidents",
            headers=citizen_headers,
            data={
                "category": "Flood / Flash Flooding",
                "description": "मुठा नदीजवळ घरात पाणी शिरले आहे, चार लोक अडकले आहेत.",
                "reporter_severity": "High",
                "language": "mr",
                "latitude": "18.5142",
                "longitude": "73.8498",
                "accuracy_meters": "12",
                "location_source": "gps",
                "address_text": "Deccan Riverbank Road, Pune",
            },
            files=[
                ("images", ("flood.png", make_test_png_bytes(), "image/png")),
                ("audio", ("marathi_voice.wav", b"RIFF0000WAVEfmt ", "audio/wav")),
            ],
        )
    assert sub.status_code == 201, sub.text
    inc = sub.json()
    inc_id = inc["id"]
    inc_code = inc["incident_code"]
    assert inc_code.startswith("RQV-")
    assert inc["ai_recommended_priority"] == "Critical"
    assert inc["status"] == "Pending Verification"
    assert len(inc["media"]) == 2

    # 7. Admin logs in and receives notification
    admin_login = client.post(
        "/api/auth/login",
        json={"email": "admin@resqvoice.org", "password": "AdminPass123"},
    )
    admin_headers = {"Authorization": f"Bearer {admin_login.json()['access_token']}"}

    notifs = client.get("/api/notifications", headers=admin_headers)
    assert notifs.status_code == 200
    assert notifs.json()["unread_count"] >= 1

    # 8-9. Admin reviews and verifies incident
    verify = client.patch(
        f"/api/incidents/{inc_id}/review",
        headers=admin_headers,
        json={"action": "verify", "approved_priority": "Critical", "admin_notes": "Confirmed via callback."},
    )
    assert verify.status_code == 200
    assert verify.json()["status"] == "Verified"
    assert verify.json()["approved_priority"] == "Critical"

    # 10-11. Admin approves assignment to responder
    responders = client.get("/api/responders", headers=admin_headers).json()
    responder_id = responders[0]["id"]
    assign = client.post(
        "/api/assignments",
        headers=admin_headers,
        json={
            "incident_id": inc_id,
            "responder_id": responder_id,
            "admin_instructions": "Proceed with inflatable rescue boat.",
        },
    )
    assert assign.status_code == 201, assign.text
    assignment_id = assign.json()["id"]

    # 12-16. Responder logs in, accepts, updates En Route -> On Scene -> Resolved
    resp_login = client.post(
        "/api/auth/login",
        json={"email": "responder@resqvoice.org", "password": "RespPass123"},
    )
    resp_headers = {"Authorization": f"Bearer {resp_login.json()['access_token']}"}

    my_assignments = client.get("/api/assignments", headers=resp_headers).json()
    assert len(my_assignments) == 1

    for next_status in ["Accepted", "En Route", "On Scene", "Resolved"]:
        upd = client.patch(
            f"/api/assignments/{assignment_id}/status",
            headers=resp_headers,
            json={"status": next_status, "progress_note": f"Unit is now {next_status}"},
        )
        assert upd.status_code == 200, upd.text

    # 17. Citizen sees Resolved status & Admin sees resolved analytics + audit logs
    citizen_view = client.get(f"/api/incidents/{inc_id}", headers=citizen_headers)
    assert citizen_view.status_code == 200
    assert citizen_view.json()["status"] == "Resolved"

    analytics = client.get("/api/analytics/summary").json()
    assert analytics["kpis"]["total_incidents"] == 1
    assert analytics["kpis"]["resolved_incidents"] == 1

    audits = client.get("/api/analytics/audit-logs", headers=admin_headers)
    assert audits.status_code == 200
    assert audits.json()["total"] >= 4


def test_rbac_security_duplicate_flag_and_sos_limits():
    client = TestClient(app)

    client.post(
        "/api/auth/register",
        json={
            "email": "sec.citizen@resqvoice.org",
            "full_name": "Security Test Citizen",
            "password": "Password123",
            "role": "CITIZEN",
        },
    )
    cit_token = client.post(
        "/api/auth/login",
        json={"email": "sec.citizen@resqvoice.org", "password": "Password123"},
    ).json()["access_token"]
    cit_headers = {"Authorization": f"Bearer {cit_token}"}

    # Citizen cannot access admin queue, audit logs, or verify incidents
    assert client.get("/api/incidents", headers=cit_headers).status_code == 403
    assert client.get("/api/analytics/audit-logs", headers=cit_headers).status_code == 403
    assert client.get("/api/incidents/my").status_code == 401

    # SOS requires explicit confirmation & enforces rate limit
    bad_sos = client.post(
        "/api/incidents/sos",
        headers=cit_headers,
        json={"confirmed": False, "latitude": 18.52, "longitude": 73.85},
    )
    assert bad_sos.status_code == 400

    sos1 = client.post(
        "/api/incidents/sos",
        headers=cit_headers,
        json={"confirmed": True, "latitude": 18.52, "longitude": 73.85, "address_text": "FC Road, Pune"},
    )
    assert sos1.status_code == 201
    assert sos1.json()["ai_analysis"]["status"] == "unavailable"  # Honest state when GEMINI_API_KEY unset

    sos2 = client.post(
        "/api/incidents/sos",
        headers=cit_headers,
        json={"confirmed": True, "latitude": 18.52, "longitude": 73.85},
    )
    assert sos2.status_code == 429

    # Public map must NOT expose contact_phone or reporter_name
    pub_map = client.get("/api/incidents/public-map").json()
    assert len(pub_map) == 1
    assert "contact_phone" not in pub_map[0]
    assert "reporter_name" not in pub_map[0]

    # Duplicate report at same coordinates gets flagged, not discarded
    dup = client.post(
        "/api/incidents",
        headers=cit_headers,
        data={
            "category": "Other Disaster Distress",
            "description": "Emergency SOS distress alert triggered by citizen near FC Road Pune",
            "reporter_severity": "High",
            "language": "en",
            "latitude": "18.5201",
            "longitude": "73.8501",
            "location_source": "gps",
        },
    )
    assert dup.status_code == 201
    assert dup.json()["duplicate_of_id"] == sos1.json()["id"]
