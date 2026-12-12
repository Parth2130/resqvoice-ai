# ResQVoice AI — Detect Faster. Respond Smarter. Save Lives.

Full-stack multilingual emergency reporting and human-supervised response coordination platform built with **React + Vite + Tailwind CSS + Leaflet + Recharts** on the frontend and **Python FastAPI + SQLAlchemy + Alembic + Supabase PostgreSQL + Firebase Auth + Google Gemini AI (6 specialized agents)** on the backend.

> **IMPORTANT SAFETY NOTICE:** ResQVoice AI is an intelligent coordination platform and NOT a replacement for official emergency services. In immediate life-threatening emergencies, always dial **112** (India) directly.

---

## Architecture Highlights

- **Six Modular Gemini AI Agents** (`backend/app/agents/`):
  1. `reporting_agent.py` — Multilingual (English, Hindi, Marathi) text, audio & image intake + missing info detection.
  2. `classification_agent.py` — Structured JSON hazard classification & entity extraction.
  3. `priority_agent.py` — Deterministic life-safety rules + Gemini advisory priority & confidence.
  4. `location_agent.py` — Coordinate validation, completeness scoring & OpenStreetMap Nominatim reverse geocoding.
  5. `resource_agent.py` — Verified emergency resource matching ranked by Haversine distance.
  6. `coordination_agent.py` — Operator-ready summary & responder recommendations requiring human approval.
- **Three Role-Isolated Portals**: Citizen Portal, Admin / Command Centre, and Responder Portal enforced via server-side RBAC.
- **Real-Time WebSockets**: Live updates for command centre notifications, responder assignments, and disaster map markers (`/ws/notifications`, `/ws/map`).
- **Database Schema (11 Tables via SQLAlchemy + Alembic)**: `users`, `incidents`, `incident_locations`, `incident_media`, `ai_analysis`, `responders`, `resources`, `assignments`, `status_history`, `notifications`, `audit_logs`.

---

## Local Setup & Running Locally

### 1. Backend Setup
```powershell
cd backend
copy .env.example .env
# Edit .env to add your GEMINI_API_KEY, DATABASE_URL (Supabase PostgreSQL), and Firebase credentials if available.
.\.venv\Scripts\alembic.exe upgrade head
.\.venv\Scripts\python.exe seed_dev.py   # Development demo records ONLY
.\.venv\Scripts\uvicorn.exe app.main:app --reload --port 8000
```

### 2. Frontend Setup
```powershell
cd frontend
copy .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173`. API docs are available at `http://127.0.0.1:8000/docs`.

---

## Demo Accounts (Development Only)

After running `python seed_dev.py` (when `ENVIRONMENT=development` and `ALLOW_DEV_LOCAL_AUTH=true`):
- **Citizen:** `citizen.demo@resqvoice.org` / `DemoCitizen@2026`
- **Admin:** `admin.demo@resqvoice.org` / `DemoAdmin@2026`
- **Responder:** `responder.demo@resqvoice.org` / `DemoResponder@2026`

---

## Running Automated Tests
```powershell
cd backend
.\.venv\Scripts\pytest.exe -v
```

---

## Production Deployment

### Database (Supabase PostgreSQL)
1. Create a Supabase project and copy the PostgreSQL connection string (`postgresql+psycopg://postgres:<PASSWORD>@db.<REF>.supabase.co:5432/postgres?sslmode=require`).
2. Create a private storage bucket named `incident-media`.
3. Set `DATABASE_URL`, `SUPABASE_URL`, and `SUPABASE_SERVICE_ROLE_KEY` on the backend host (never expose `SUPABASE_SERVICE_ROLE_KEY` in frontend env vars).
4. Run `alembic upgrade head`.

### Authentication (Firebase)
1. Enable Email/Password in Firebase Authentication.
2. Put public web client keys into `frontend/.env` (`VITE_FIREBASE_*`).
3. Put the Firebase Admin service account JSON into `FIREBASE_CREDENTIALS_JSON` on the backend and set `ALLOW_DEV_LOCAL_AUTH=false` in production.

### Backend (Render)
Use the included `render.yaml` Blueprint or deploy `backend/` with:
- Build: `pip install -r requirements.txt`
- Start: `alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port $PORT`

### Frontend (Vercel / Netlify)
Deploy `frontend/` (includes `vercel.json` SPA rewrites) with `VITE_API_BASE_URL` pointing to your Render backend URL.
