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
from app.config.settings import get_settings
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
        organization="Pune Disaster Force",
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
            category="Hospitals",
            address="Station Road",
            city="Pune",
            state="Maharashtra",
            latitude=18.5246,
            longitude=73.8732,
            contact_phone="+91 20 2612 8000",
            verification_status="Verified",
            availability_status="Available",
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
    img = Image.new("RGB", (32, 32), color=(30, 115, 190))
    img.save(buf, format="PNG")
    return buf.getvalue()


def test_complete_marathi_voice_image_and_full_lifecycle():
    """Covers Tests 1, 3, 4, 6, 8, 9, 10, 11, 12, 13, 14, 15."""
    client = TestClient(app)

    # TEST 1: Citizen creates account & logs in
    reg = client.post(
        "/api/auth/register",
        json={
            "email": "marathi.citizen@resqvoice.org",
            "full_name": "Rohan Joshi",
            "password": "CitizenPassword1",
            "confirm_password": "CitizenPassword1",
            "phone": "+91 9822001122",
            "preferred_language": "mr",
            "role": "CITIZEN",
        },
    )
    assert reg.status_code == 201, reg.text

    login = client.post(
        "/api/auth/login",
        json={"email": "marathi.citizen@resqvoice.org", "password": "CitizenPassword1"},
    )
    assert login.status_code == 200
    citizen_token = login.json()["access_token"]
    citizen_headers = {"Authorization": f"Bearer {citizen_token}"}

    # TESTS 3, 4, 6: Marathi voice + image + GPS report with Gemini pipeline mocked
    mock_orch = OrchestratorResult(
        overall_ai_status="completed",
        is_demo_fallback=False,
        model_name="gemini-4-hydrogen",
        processing_time_ms=210,
        reporting=ReportingAgentOutput(
            status="completed",
            language_detected="mr",
            translated_english_summary="Severe flooding near Mutha river; 4 residents stranded.",
            audio_transcript="मुठा नदीजवळ घरात पाणी शिरले आहे, चार लोक अडकले आहेत.",
            image_observations=["Waterlogged street visible; image alone does not verify location."],
            missing_information=["Exact house number"],
        ),
        classification=ClassificationAgentOutput(
            status="completed",
            detected_category="Flood",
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
        resources=ResourceAgentOutput(matched_categories=["Hospitals"], resources=[]),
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
                "category": "Flood",
                "description": "मुठा नदीजवळ घरात पाणी शिरले आहे, चार लोक अडकले आहेत.",
                "reporter_severity": "High",
                "language": "mr",
                "latitude": "18.5142",
                "longitude": "73.8498",
                "accuracy_meters": "12",
                "location_source": "gps",
                "address_text": "Deccan Riverbank Road, Pune",
                "people_affected_reported": "4",
            },
            files=[
                ("images", ("flood.png", make_test_png_bytes(), "image/png")),
                ("audio", ("marathi_voice.wav", b"RIFF0000WAVEfmt ", "audio/wav")),
            ],
        )
    assert sub.status_code == 201, sub.text
    inc = sub.json()
    inc_id = inc["id"]
    assert inc["incident_code"].startswith("RQ-")
    assert inc["ai_recommended_priority"] == "Critical"
    assert inc["status"] == "PENDING_VERIFICATION"
    assert len(inc["media"]) == 2
    assert len(inc["status_history"]) >= 3  # SUBMITTED -> PENDING_AI_ANALYSIS -> PENDING_VERIFICATION

    # TESTS 8, 9, 10: Admin logs in, sees incident, reviews AI, verifies incident
    admin_login = client.post(
        "/api/auth/login",
        json={"email": "admin@resqvoice.org", "password": "AdminPass123"},
    )
    admin_headers = {"Authorization": f"Bearer {admin_login.json()['access_token']}"}

    admin_list = client.get("/api/admin/incidents", headers=admin_headers)
    assert admin_list.status_code == 200
    assert admin_list.json()["total"] == 1

    ai_view = client.get(f"/api/ai/analysis/{inc_id}", headers=admin_headers)
    assert ai_view.status_code == 200
    assert ai_view.json()["model_name"] == "gemini-4-hydrogen"

    verify = client.post(
        f"/api/admin/incidents/{inc_id}/verify",
        headers=admin_headers,
        json={"approved_priority": "Critical", "admin_notes": "Confirmed via callback."},
    )
    assert verify.status_code == 200, verify.text
    assert verify.json()["status"] == "VERIFIED"
    assert verify.json()["approved_priority"] == "Critical"
    assert len(verify.json()["reviews"]) == 1

    # TEST 11: Admin assigns responder
    responders = client.get("/api/admin/responders", headers=admin_headers).json()
    responder_id = responders[0]["id"]
    assign = client.post(
        "/api/admin/assignments",
        headers=admin_headers,
        json={
            "incident_id": inc_id,
            "responder_id": responder_id,
            "admin_instructions": "Proceed with inflatable rescue boat.",
        },
    )
    assert assign.status_code == 201, assign.text
    assignment_id = assign.json()["id"]

    # TESTS 12 & 13: Responder accepts & updates RESPONDING -> ON_SCENE -> RESOLVED
    resp_login = client.post(
        "/api/auth/login",
        json={"email": "responder@resqvoice.org", "password": "RespPass123"},
    )
    resp_headers = {"Authorization": f"Bearer {resp_login.json()['access_token']}"}

    my_assignments = client.get("/api/responder/assignments", headers=resp_headers).json()
    assert len(my_assignments) == 1

    acc = client.post(
        f"/api/responder/assignments/{assignment_id}/accept",
        headers=resp_headers,
        json={"progress_note": "En route shortly"},
    )
    assert acc.status_code == 200, acc.text

    for next_status in ["Responding", "On Scene", "Resolved"]:
        upd = client.patch(
            f"/api/responder/assignments/{assignment_id}/status",
            headers=resp_headers,
            json={"status": next_status, "progress_note": f"Unit is now {next_status}"},
        )
        assert upd.status_code == 200, upd.text

    # TEST 14: Citizen sees RESOLVED status & full timeline
    citizen_view = client.get(f"/api/incidents/{inc_id}", headers=citizen_headers)
    assert citizen_view.status_code == 200
    assert citizen_view.json()["status"] == "RESOLVED"

    timeline = client.get(f"/api/incidents/{inc_id}/timeline", headers=citizen_headers)
    assert timeline.status_code == 200
    assert len(timeline.json()["timeline"]) >= 7

    # TEST 15: Admin reviews and closes resolved incident
    close_res = client.post(
        f"/api/admin/incidents/{inc_id}/close",
        headers=admin_headers,
        json={"closure_notes": "All 4 residents rescued safely."},
    )
    assert close_res.status_code == 200, close_res.text
    assert close_res.json()["status"] == "CLOSED"

    dash = client.get("/api/admin/dashboard", headers=admin_headers).json()
    assert dash["kpis"]["total_incidents"] == 1
    assert dash["kpis"]["closed_incidents"] == 1


def test_english_manual_location_gemini_unavailable_and_demo_fallback():
    """Covers Tests 2, 5, 7 (report saved even when Gemini unavailable, and Demo AI Fallback labeled honestly)."""
    client = TestClient(app)
    client.post(
        "/api/auth/register",
        json={
            "email": "eng.citizen@resqvoice.org",
            "full_name": "Ananya Sharma",
            "password": "Password123",
            "confirm_password": "Password123",
            "role": "CITIZEN",
        },
    )
    cit_token = client.post(
        "/api/auth/login",
        json={"email": "eng.citizen@resqvoice.org", "password": "Password123"},
    ).json()["access_token"]
    cit_headers = {"Authorization": f"Bearer {cit_token}"}

    settings = get_settings()
    orig_fallback = settings.DEMO_AI_FALLBACK_ENABLED
    try:
        # TEST 7a: Gemini unavailable & fallback disabled -> incident MUST still be saved cleanly!
        settings.DEMO_AI_FALLBACK_ENABLED = False
        res_unavail = client.post(
            "/api/incidents",
            headers=cit_headers,
            data={
                "category": "Fire",
                "description": "Electrical transformer fire near main market gate, heavy smoke.",
                "reporter_severity": "High",
                "language": "en",
                "location_source": "manual",
                "address_text": "MG Road Market Gate, Pune",
            },
        )
        assert res_unavail.status_code == 201, res_unavail.text
        data1 = res_unavail.json()
        assert data1["status"] == "PENDING_VERIFICATION"
        assert data1["ai_analysis"]["status"] == "unavailable"
        assert data1["ai_analysis"]["is_demo_fallback"] is False

        # TEST 7b: Demo AI fallback enabled when GEMINI_API_KEY missing -> explicitly labeled NOT Gemini
        settings.DEMO_AI_FALLBACK_ENABLED = True
        res_demo = client.post(
            "/api/incidents",
            headers=cit_headers,
            data={
                "category": "Road Accident",
                "description": "Two cars collided at Baner Highway signal blocking traffic.",
                "reporter_severity": "Medium",
                "language": "en",
                "location_source": "manual",
                "address_text": "Baner Highway Signal, Pune",
            },
        )
        assert res_demo.status_code == 201, res_demo.text
        data2 = res_demo.json()
        assert data2["ai_analysis"]["status"] == "demo_fallback"
        assert data2["ai_analysis"]["is_demo_fallback"] is True
        assert "Not Gemini" in data2["ai_analysis"]["model_name"]
    finally:
        settings.DEMO_AI_FALLBACK_ENABLED = orig_fallback


def test_rbac_security_duplicate_review_clarification_and_resources():
    """Covers Tests 16 & 17 plus clarification flow, duplicate resolution, resource CRUD, and contact form."""
    client = TestClient(app)

    # Cannot register publicly as ADMIN
    bad_admin = client.post(
        "/api/auth/register",
        json={
            "email": "hack@resqvoice.org",
            "full_name": "Unauthorized",
            "password": "Password123",
            "role": "ADMIN",
        },
    )
    assert bad_admin.status_code == 422

    # Register Citizen & unverified Responder
    client.post(
        "/api/auth/register",
        json={
            "email": "sec.citizen@resqvoice.org",
            "full_name": "Security Test Citizen",
            "password": "Password123",
            "confirm_password": "Password123",
            "role": "CITIZEN",
        },
    )
    client.post(
        "/api/auth/register",
        json={
            "email": "new.resp@resqvoice.org",
            "full_name": "Unverified Responder",
            "password": "Password123",
            "confirm_password": "Password123",
            "role": "RESPONDER",
            "organization": "City EMS",
            "responder_id": "EMS-UNVER-99",
        },
    )

    cit_token = client.post(
        "/api/auth/login",
        json={"email": "sec.citizen@resqvoice.org", "password": "Password123"},
    ).json()["access_token"]
    cit_headers = {"Authorization": f"Bearer {cit_token}"}

    admin_token = client.post(
        "/api/auth/login",
        json={"email": "admin@resqvoice.org", "password": "AdminPass123"},
    ).json()["access_token"]
    admin_headers = {"Authorization": f"Bearer {admin_token}"}

    # TEST 16: Unauthorized access to admin APIs returns 403 / 401
    assert client.get("/api/admin/dashboard", headers=cit_headers).status_code == 403
    assert client.get("/api/admin/incidents", headers=cit_headers).status_code == 403
    assert client.get("/api/analytics/audit-logs", headers=cit_headers).status_code == 403
    assert client.get("/api/incidents/my").status_code == 401

    # SOS confirmation + rate limit
    assert client.post("/api/incidents/sos", headers=cit_headers, json={"confirmed": False}).status_code == 400
    sos1 = client.post(
        "/api/incidents/sos",
        headers=cit_headers,
        json={"confirmed": True, "latitude": 18.52, "longitude": 73.85, "address_text": "FC Road, Pune"},
    )
    assert sos1.status_code == 201
    assert client.post("/api/incidents/sos", headers=cit_headers, json={"confirmed": True}).status_code == 429

    # Public map hides personal citizen phone & name
    pub_map = client.get("/api/incidents/public-map").json()
    assert len(pub_map) == 1
    assert "contact_phone" not in pub_map[0]
    assert "reporter_name" not in pub_map[0]

    # TEST 17: Duplicate report at same coordinates gets flagged, NOT auto-deleted, and admin resolves it
    dup = client.post(
        "/api/incidents",
        headers=cit_headers,
        data={
            "category": "Other Emergency",
            "description": "Emergency SOS distress alert triggered near FC Road Pune",
            "reporter_severity": "High",
            "language": "en",
            "latitude": "18.5201",
            "longitude": "73.8501",
            "location_source": "gps",
        },
    )
    assert dup.status_code == 201
    dup_inc = dup.json()
    assert dup_inc["duplicate_of_id"] == sos1.json()["id"]

    dups = client.get("/api/admin/duplicates", headers=admin_headers).json()
    assert len(dups) >= 1
    res_dup = client.post(
        f"/api/admin/duplicates/{dups[0]['id']}/resolve",
        headers=admin_headers,
        json={"decision": "LINKED", "note": "Same intersection, keep both for evidence."},
    )
    assert res_dup.status_code == 200
    assert res_dup.json()["decision_status"] == "LINKED"

    # Clarification flow
    clar = client.post(
        f"/api/admin/incidents/{dup_inc['id']}/clarification",
        headers=admin_headers,
        json={"message": "Please share nearest shop name."},
    )
    assert clar.status_code == 200
    assert clar.json()["status"] == "NEEDS_CLARIFICATION"

    cit_reply = client.post(
        f"/api/incidents/{dup_inc['id']}/clarify",
        headers=cit_headers,
        json={"reply": "Opposite Vaishali Restaurant on FC Road."},
    )
    assert cit_reply.status_code == 200
    assert cit_reply.json()["status"] == "PENDING_VERIFICATION"

    # Resource CRUD
    created_res = client.post(
        "/api/resources",
        headers=admin_headers,
        json={
            "name": "Shivajinagar Fire Post",
            "category": "Fire Stations",
            "address": "JM Road",
            "city": "Pune",
            "latitude": 18.528,
            "longitude": 73.847,
            "contact_phone": "101",
            "source_name": "PMC Fire Dept",
            "availability_status": "Available",
        },
    )
    assert created_res.status_code == 201
    rid = created_res.json()["id"]
    assert client.patch(
        f"/api/resources/{rid}/availability",
        headers=admin_headers,
        json={"availability_status": "Limited"},
    ).status_code == 200
    assert client.delete(f"/api/resources/{rid}", headers=admin_headers).status_code == 200

    # Contact form persistence
    contact = client.post(
        "/api/contact",
        json={
            "full_name": "Civic Reviewer",
            "email": "reviewer@example.org",
            "subject": "Feedback on Marathi Voice",
            "message_type": "feedback",
            "message": "Clear workflow and great emergency safety disclaimers.",
        },
    )
    assert contact.status_code == 201
