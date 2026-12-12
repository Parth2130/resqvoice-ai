# ResQVoice AI — Detect Faster. Respond Smarter. Save Lives.

Full-stack multilingual emergency reporting and human-supervised response coordination platform built with **React + Vite + Tailwind CSS + Leaflet + Recharts** on the frontend and **Python FastAPI + SQLAlchemy + Alembic + PostgreSQL / SQLite + Firebase Auth + Google Gemini AI (`gemini-4-hydrogen`, 6 specialized agents)** on the backend.

> **IMPORTANT SAFETY NOTICE:** ResQVoice AI is an emergency reporting and coordination support platform. For immediate danger, contact the official emergency services directly. Do not wait for this platform to process your report. In India, dial **112** directly.

---

## Architecture Highlights

- **Six Modular Gemini AI Agents** (`backend/app/agents/`):
  1. `reporting_agent.py` — Multilingual (English, Hindi, Marathi) text, audio & image intake + missing info detection.
  2. `classification_agent.py` — Structured JSON hazard classification across 8 categories & entity extraction.
  3. `priority_agent.py` — Deterministic life-safety rules + Gemini advisory priority (`Critical`, `High`, `Medium`, `Low`, `Unassessed`) & confidence.
  4. `location_agent.py` — Coordinate validation, completeness scoring & OpenStreetMap Nominatim reverse geocoding.
  5. `resource_agent.py` — Verified emergency resource matching ranked by Haversine distance.
  6. `coordination_agent.py` — Operator-ready summary & responder recommendations requiring human approval.
- **Three Role-Isolated Portals**: Citizen Portal, 11-module Admin Command Centre, and 6-module Responder Portal enforced via server-side RBAC.
- **Real-Time WebSockets**: Live updates for notifications (`/ws/notifications`) and incident map markers (`/ws/map`).
- **Database Schema (14 Tables via SQLAlchemy + Alembic)**: `users`, `incidents`, `incident_locations`, `incident_media`, `ai_analysis`, `incident_reviews`, `incident_duplicates`, `responders`, `assignments`, `resources`, `status_history`, `notifications`, `audit_logs`, `contact_messages`.

---

## Local Setup & Running Locally

### 1. Backend Setup
```powershell
cd backend
copy .env.example .env
# Edit .env to add your GEMINI_API_KEY, DATABASE_URL (Supabase PostgreSQL), and Firebase credentials if available.
.\.venv\Scripts\alembic.exe upgrade head
.\.venv\Scripts\python.exe seed_dev.py
.\.venv\Scripts\uvicorn.exe app.main:app --reload --port 8000
```

### 2. Frontend Setup
```powershell
cd frontend
copy .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173`. API Swagger docs are available at `http://127.0.0.1:8000/docs`.

---

## Demo Accounts (Development Mode Only)

After running `seed_dev.py` (when `ENVIRONMENT=development` and `ALLOW_DEV_LOCAL_AUTH=true`):
- **Citizen:** `citizen.demo@resqvoice.org` / `DemoCitizen@2026`
- **Admin:** `admin.demo@resqvoice.org` / `DemoAdmin@2026`
- **Responder:** `responder.demo@resqvoice.org` / `DemoResponder@2026`
- **EMS Responder:** `responder2.demo@resqvoice.org` / `DemoResponder@2026`

---

## Running Automated Tests
```powershell
cd backend
.\.venv\Scripts\pytest.exe -v
```

For full documentation, see [docs/architecture.md](docs/architecture.md), [docs/setup.md](docs/setup.md), and [docs/api-documentation.md](docs/api-documentation.md).
