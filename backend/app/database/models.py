from datetime import datetime, timezone
from typing import List, Optional

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    JSON,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.connection import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"
    __table_args__ = (
        CheckConstraint("role IN ('CITIZEN', 'ADMIN', 'RESPONDER')", name="ck_users_role"),
        CheckConstraint("preferred_language IN ('en', 'hi', 'mr')", name="ck_users_lang"),
        Index("ix_users_role", "role"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    firebase_uid: Mapped[Optional[str]] = mapped_column(String(128), unique=True, nullable=True, index=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    full_name: Mapped[str] = mapped_column(String(150), nullable=False)
    phone: Mapped[Optional[str]] = mapped_column(String(30), nullable=True)
    password_hash: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    role: Mapped[str] = mapped_column(String(20), nullable=False, default="CITIZEN")
    preferred_language: Mapped[str] = mapped_column(String(10), nullable=False, default="en")
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    fcm_token: Mapped[Optional[str]] = mapped_column(String(512), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow
    )

    reported_incidents: Mapped[List["Incident"]] = relationship(
        "Incident", back_populates="reporter", foreign_keys="Incident.reporter_id"
    )
    responder_profile: Mapped[Optional["Responder"]] = relationship(
        "Responder", back_populates="user", uselist=False
    )
    notifications: Mapped[List["Notification"]] = relationship(
        "Notification", back_populates="user", cascade="all, delete-orphan"
    )


class Incident(Base):
    __tablename__ = "incidents"
    __table_args__ = (
        CheckConstraint(
            "reporter_severity IN ('Critical', 'High', 'Medium', 'Low')",
            name="ck_incidents_reporter_severity",
        ),
        CheckConstraint(
            "status IN ('SUBMITTED', 'PENDING_AI_ANALYSIS', 'PENDING_VERIFICATION', 'VERIFIED', "
            "'ASSIGNED', 'ACCEPTED', 'RESPONDING', 'ON_SCENE', 'RESOLVED', 'CLOSED', "
            "'REJECTED', 'NEEDS_CLARIFICATION', 'ASSIGNMENT_DECLINED', 'CANCELLED')",
            name="ck_incidents_status",
        ),
        Index("ix_incidents_status_created", "status", "created_at"),
        Index("ix_incidents_category", "category"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    incident_code: Mapped[str] = mapped_column(String(32), unique=True, nullable=False, index=True)
    reporter_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    is_sos: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    is_demo: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    category: Mapped[str] = mapped_column(String(100), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    language: Mapped[str] = mapped_column(String(10), nullable=False, default="en")
    input_mode: Mapped[str] = mapped_column(String(20), nullable=False, default="text")
    reporter_severity: Mapped[str] = mapped_column(String(20), nullable=False, default="Medium")
    people_affected_reported: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    ai_recommended_priority: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)
    approved_priority: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)
    status: Mapped[str] = mapped_column(String(40), nullable=False, default="SUBMITTED")
    rejection_reason: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    admin_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    clarification_request: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    citizen_clarification_reply: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    contact_phone: Mapped[Optional[str]] = mapped_column(String(30), nullable=True)
    duplicate_of_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("incidents.id", ondelete="SET NULL"), nullable=True
    )
    duplicate_score: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    verified_by_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    verified_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    resolved_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    closed_by_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    closed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow
    )

    reporter: Mapped["User"] = relationship("User", back_populates="reported_incidents", foreign_keys=[reporter_id])
    verified_by: Mapped[Optional["User"]] = relationship("User", foreign_keys=[verified_by_id])
    closed_by: Mapped[Optional["User"]] = relationship("User", foreign_keys=[closed_by_id])
    location: Mapped[Optional["IncidentLocation"]] = relationship(
        "IncidentLocation", back_populates="incident", uselist=False, cascade="all, delete-orphan"
    )
    media: Mapped[List["IncidentMedia"]] = relationship(
        "IncidentMedia", back_populates="incident", cascade="all, delete-orphan"
    )
    ai_analysis: Mapped[Optional["AIAnalysis"]] = relationship(
        "AIAnalysis", back_populates="incident", uselist=False, cascade="all, delete-orphan"
    )
    reviews: Mapped[List["IncidentReview"]] = relationship(
        "IncidentReview", back_populates="incident", cascade="all, delete-orphan", order_by="IncidentReview.created_at"
    )
    duplicate_flags: Mapped[List["IncidentDuplicate"]] = relationship(
        "IncidentDuplicate",
        back_populates="incident",
        foreign_keys="IncidentDuplicate.incident_id",
        cascade="all, delete-orphan",
    )
    assignments: Mapped[List["Assignment"]] = relationship(
        "Assignment", back_populates="incident", cascade="all, delete-orphan"
    )
    status_history: Mapped[List["StatusHistory"]] = relationship(
        "StatusHistory", back_populates="incident", cascade="all, delete-orphan", order_by="StatusHistory.created_at"
    )


class IncidentLocation(Base):
    __tablename__ = "incident_locations"
    __table_args__ = (
        UniqueConstraint("incident_id", name="uq_incident_location_incident_id"),
        Index("ix_incident_locations_coords", "latitude", "longitude"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    incident_id: Mapped[int] = mapped_column(ForeignKey("incidents.id", ondelete="CASCADE"), nullable=False)
    latitude: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    longitude: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    accuracy_meters: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    location_timestamp: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    location_source: Mapped[str] = mapped_column(String(20), nullable=False, default="unknown")
    address_text: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    city: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    state: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    country: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    is_coordinate_valid: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow
    )

    incident: Mapped["Incident"] = relationship("Incident", back_populates="location")


class IncidentMedia(Base):
    __tablename__ = "incident_media"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    incident_id: Mapped[int] = mapped_column(ForeignKey("incidents.id", ondelete="CASCADE"), nullable=False, index=True)
    media_type: Mapped[str] = mapped_column(String(20), nullable=False)  # image | audio
    file_name: Mapped[str] = mapped_column(String(255), nullable=False)
    mime_type: Mapped[str] = mapped_column(String(100), nullable=False)
    file_size_bytes: Mapped[int] = mapped_column(Integer, nullable=False)
    storage_provider: Mapped[str] = mapped_column(String(30), nullable=False, default="local")
    storage_path: Mapped[str] = mapped_column(String(500), nullable=False)
    transcript: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)

    incident: Mapped["Incident"] = relationship("Incident", back_populates="media")


class AIAnalysis(Base):
    __tablename__ = "ai_analysis"
    __table_args__ = (UniqueConstraint("incident_id", name="uq_ai_analysis_incident_id"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    incident_id: Mapped[int] = mapped_column(ForeignKey("incidents.id", ondelete="CASCADE"), nullable=False)
    status: Mapped[str] = mapped_column(
        String(30), nullable=False, default="unavailable"
    )  # completed | demo_fallback | unavailable | error
    is_demo_fallback: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    model_name: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    processing_time_ms: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    summary: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    detected_category: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    extracted_facts: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    visible_hazards: Mapped[Optional[list]] = mapped_column(JSON, nullable=True)
    people_affected: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    missing_information: Mapped[Optional[list]] = mapped_column(JSON, nullable=True)
    recommended_priority: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)
    priority_reason: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    confidence: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    deterministic_rules_triggered: Mapped[Optional[list]] = mapped_column(JSON, nullable=True)
    location_assessment: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    recommended_resources: Mapped[Optional[list]] = mapped_column(JSON, nullable=True)
    coordination_brief: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    raw_error: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow
    )

    incident: Mapped["Incident"] = relationship("Incident", back_populates="ai_analysis")


class IncidentReview(Base):
    __tablename__ = "incident_reviews"
    __table_args__ = (Index("ix_incident_reviews_incident", "incident_id", "created_at"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    incident_id: Mapped[int] = mapped_column(ForeignKey("incidents.id", ondelete="CASCADE"), nullable=False)
    reviewer_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    action: Mapped[str] = mapped_column(
        String(40), nullable=False
    )  # verify | reject | request_clarification | update_priority | close | add_note
    old_status: Mapped[Optional[str]] = mapped_column(String(40), nullable=True)
    new_status: Mapped[str] = mapped_column(String(40), nullable=False)
    approved_priority: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)
    reason: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)

    incident: Mapped["Incident"] = relationship("Incident", back_populates="reviews")
    reviewer: Mapped["User"] = relationship("User", foreign_keys=[reviewer_id])


class IncidentDuplicate(Base):
    __tablename__ = "incident_duplicates"
    __table_args__ = (
        CheckConstraint(
            "decision_status IN ('FLAGGED', 'MARKED_DUPLICATE', 'LINKED', 'KEPT_SEPARATE')",
            name="ck_incident_duplicates_decision",
        ),
        Index("ix_incident_duplicates_pair", "incident_id", "candidate_incident_id"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    incident_id: Mapped[int] = mapped_column(ForeignKey("incidents.id", ondelete="CASCADE"), nullable=False)
    candidate_incident_id: Mapped[int] = mapped_column(ForeignKey("incidents.id", ondelete="CASCADE"), nullable=False)
    similarity_score: Mapped[float] = mapped_column(Float, nullable=False)
    signals: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    decision_status: Mapped[str] = mapped_column(String(30), nullable=False, default="FLAGGED")
    reviewed_by_id: Mapped[Optional[int]] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    decision_note: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow
    )

    incident: Mapped["Incident"] = relationship(
        "Incident", back_populates="duplicate_flags", foreign_keys=[incident_id]
    )
    candidate_incident: Mapped["Incident"] = relationship(
        "Incident", foreign_keys=[candidate_incident_id]
    )
    reviewed_by: Mapped[Optional["User"]] = relationship("User", foreign_keys=[reviewed_by_id])


class Responder(Base):
    __tablename__ = "responders"
    __table_args__ = (
        CheckConstraint(
            "availability_status IN ('Available', 'Busy', 'Off Duty')",
            name="ck_responders_availability",
        ),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    badge_number: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)
    organization: Mapped[str] = mapped_column(String(150), nullable=False, default="Municipal Emergency Services")
    unit_name: Mapped[str] = mapped_column(String(150), nullable=False)
    specialization: Mapped[str] = mapped_column(String(100), nullable=False)
    station_name: Mapped[str] = mapped_column(String(150), nullable=False)
    city: Mapped[str] = mapped_column(String(100), nullable=False, default="Pune")
    latitude: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    longitude: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    availability_status: Mapped[str] = mapped_column(String(30), nullable=False, default="Available")
    is_verified: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow
    )

    user: Mapped["User"] = relationship("User", back_populates="responder_profile")
    assignments: Mapped[List["Assignment"]] = relationship("Assignment", back_populates="responder")


class Resource(Base):
    __tablename__ = "resources"
    __table_args__ = (
        CheckConstraint(
            "category IN ('Hospitals', 'Fire Stations', 'Police Stations', 'Ambulance Services', 'Emergency Shelters', 'Disaster Relief Centres')",
            name="ck_resources_category",
        ),
        CheckConstraint(
            "availability_status IN ('Available', 'Limited', 'Unavailable', 'Unknown')",
            name="ck_resources_availability",
        ),
        Index("ix_resources_category_city", "category", "city"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    category: Mapped[str] = mapped_column(String(50), nullable=False)
    address: Mapped[str] = mapped_column(String(400), nullable=False)
    city: Mapped[str] = mapped_column(String(100), nullable=False)
    state: Mapped[str] = mapped_column(String(100), nullable=False, default="Maharashtra")
    latitude: Mapped[float] = mapped_column(Float, nullable=False)
    longitude: Mapped[float] = mapped_column(Float, nullable=False)
    contact_phone: Mapped[str] = mapped_column(String(60), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    verification_status: Mapped[str] = mapped_column(String(40), nullable=False, default="Verified")
    availability_status: Mapped[str] = mapped_column(String(30), nullable=False, default="Unknown")
    source_name: Mapped[str] = mapped_column(String(200), nullable=False)
    source_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    last_verified_date: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)
    is_demo: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow
    )


class Assignment(Base):
    __tablename__ = "assignments"
    __table_args__ = (
        CheckConstraint(
            "status IN ('Pending', 'Accepted', 'Responding', 'On Scene', 'Resolved', 'Declined', 'Cancelled')",
            name="ck_assignments_status",
        ),
        Index("ix_assignments_responder_status", "responder_id", "status"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    assignment_code: Mapped[str] = mapped_column(String(32), unique=True, nullable=False, index=True)
    incident_id: Mapped[int] = mapped_column(ForeignKey("incidents.id", ondelete="CASCADE"), nullable=False, index=True)
    responder_id: Mapped[int] = mapped_column(ForeignKey("responders.id", ondelete="CASCADE"), nullable=False, index=True)
    assigned_by_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    status: Mapped[str] = mapped_column(String(30), nullable=False, default="Pending")
    admin_instructions: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    recommended_resource_ids: Mapped[Optional[list]] = mapped_column(JSON, nullable=True)
    ai_recommendation_note: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    decline_reason: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    progress_note: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    assigned_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)
    accepted_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow
    )

    incident: Mapped["Incident"] = relationship("Incident", back_populates="assignments")
    responder: Mapped["Responder"] = relationship("Responder", back_populates="assignments")
    assigned_by: Mapped["User"] = relationship("User", foreign_keys=[assigned_by_id])


class StatusHistory(Base):
    __tablename__ = "status_history"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    incident_id: Mapped[int] = mapped_column(ForeignKey("incidents.id", ondelete="CASCADE"), nullable=False, index=True)
    changed_by_id: Mapped[Optional[int]] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    old_status: Mapped[Optional[str]] = mapped_column(String(40), nullable=True)
    new_status: Mapped[str] = mapped_column(String(40), nullable=False)
    note: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)

    incident: Mapped["Incident"] = relationship("Incident", back_populates="status_history")
    changed_by: Mapped[Optional["User"]] = relationship("User", foreign_keys=[changed_by_id])


class Notification(Base):
    __tablename__ = "notifications"
    __table_args__ = (Index("ix_notifications_user_read", "user_id", "is_read"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    incident_id: Mapped[Optional[int]] = mapped_column(ForeignKey("incidents.id", ondelete="SET NULL"), nullable=True)
    event_type: Mapped[str] = mapped_column(String(50), nullable=False)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    message: Mapped[str] = mapped_column(Text, nullable=False)
    is_read: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)

    user: Mapped["User"] = relationship("User", back_populates="notifications")


class AuditLog(Base):
    __tablename__ = "audit_logs"
    __table_args__ = (Index("ix_audit_logs_created", "created_at"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    actor_id: Mapped[Optional[int]] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    actor_role: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)
    action: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    target_type: Mapped[str] = mapped_column(String(50), nullable=False)
    target_id: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    details: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    ip_address: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)

    actor: Mapped[Optional["User"]] = relationship("User", foreign_keys=[actor_id])


class ContactMessage(Base):
    __tablename__ = "contact_messages"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    full_name: Mapped[str] = mapped_column(String(150), nullable=False)
    email: Mapped[str] = mapped_column(String(255), nullable=False)
    subject: Mapped[str] = mapped_column(String(200), nullable=False)
    message_type: Mapped[str] = mapped_column(String(40), nullable=False, default="inquiry")
    message: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)
