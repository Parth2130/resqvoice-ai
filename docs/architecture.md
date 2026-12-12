# ResQVoice AI — System Architecture

## Overview

ResQVoice AI is a multilingual, human-supervised emergency reporting and response coordination platform built with a **React + Vite + Tailwind CSS** frontend and a **Python FastAPI + SQLAlchemy + PostgreSQL/SQLite** backend.

## Core Safety Principle

> **Human-in-the-Loop Mandatory:** Google Gemini (`gemini-4-hydrogen`) assists with multilingual transcription, classification, priority suggestion, location validation, resource matching, and coordination briefs. Gemini **never** independently dispatches emergency services or overrides administrator authorization. Every citizen report is committed to the database **before** AI execution so AI outages never discard emergency data.

## 6-Agent Pipeline (`backend/app/agents/`)

1. **Agent 1 — Reporting Agent (`reporting_agent.py`)**: Processes voice (`audio/*`), text, and images (`image/*`) in English, Hindi, and Marathi; identifies missing information and drafts follow-up questions.
2. **Agent 2 — Classification Agent (`classification_agent.py`)**: Classifies into 8 supported categories (`Fire`, `Flood`, `Road Accident`, `Medical Emergency`, `Building Collapse`, `Natural Disaster`, `Missing Person`, `Other Emergency`) and extracts structured JSON facts.
3. **Agent 3 — Priority Assistant (`priority_agent.py`)**: Evaluates transparent deterministic life-safety rules (SOS flags, entrapment/life-safety keywords, missing location) alongside AI reasoning to suggest `Critical`, `High`, `Medium`, `Low`, or `Unassessed` with calibrated confidence.
4. **Agent 4 — Location Agent (`location_agent.py`)**: Validates coordinates, computes location completeness (`Complete`, `Partial`, `Missing`), and optionally reverse-geocodes via OpenStreetMap Nominatim.
5. **Agent 5 — Resource Agent (`resource_agent.py`)**: Queries verified database resources (`Hospitals`, `Fire Stations`, `Police Stations`, `Ambulance Services`, `Emergency Shelters`, `Disaster Relief Centres`) ranked by Haversine distance.
6. **Agent 6 — Coordination Agent (`coordination_agent.py`)**: Recommends verified available responders and drafts an operator summary requiring human approval.

## Database Schema (14 Relational Tables)

- `users`, `incidents`, `incident_locations`, `incident_media`, `ai_analysis`, `incident_reviews`, `incident_duplicates`, `responders`, `assignments`, `resources`, `status_history`, `notifications`, `audit_logs`, `contact_messages`.

## Incident Lifecycle State Machine

`SUBMITTED` → `PENDING_AI_ANALYSIS` → `PENDING_VERIFICATION` → `VERIFIED` → `ASSIGNED` → `ACCEPTED` → `RESPONDING` → `ON_SCENE` → `RESOLVED` → `CLOSED`

Additional controlled states: `NEEDS_CLARIFICATION`, `REJECTED`, `ASSIGNMENT_DECLINED`, `CANCELLED`.
