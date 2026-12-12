# ResQVoice AI — Setup & Deployment Guide

## 1. Prerequisites

- Python 3.11+ (tested on Python 3.13)
- Node.js 18+ and npm
- PostgreSQL / Supabase PostgreSQL (optional for local dev; SQLite fallback is configured by default in `.env.example`)
- Google Gemini API Key (optional for Demo AI Fallback mode; required for live Gemini 4 Hydrogen analysis)
- Firebase Project (optional for production Firebase Auth & FCM; local JWT auth works in development when `ALLOW_DEV_LOCAL_AUTH=true`)

## 2. Backend Setup

```powershell
cd backend
copy .env.example .env
# Edit .env to add GEMINI_API_KEY, DATABASE_URL, FIREBASE_CREDENTIALS_JSON, SUPABASE_* as needed.
.\.venv\Scripts\alembic.exe upgrade head
.\.venv\Scripts\python.exe seed_dev.py
.\.venv\Scripts\uvicorn.exe app.main:app --reload --port 8000
```

Swagger API documentation is available at `http://127.0.0.1:8000/docs`.

## 3. Frontend Setup

```powershell
cd frontend
copy .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173`.

## 4. Demo Accounts (Development Mode Only)

- **Citizen:** `citizen.demo@resqvoice.org` / `DemoCitizen@2026`
- **Admin (Command Centre):** `admin.demo@resqvoice.org` / `DemoAdmin@2026`
- **Responder:** `responder.demo@resqvoice.org` / `DemoResponder@2026`
- **EMS Responder:** `responder2.demo@resqvoice.org` / `DemoResponder@2026`

## 5. Deploy Everything on Render (Single Blueprint)

The root [render.yaml](../render.yaml) provisions **all three components on Render**:
1. `resqvoice-ai-db` — Render PostgreSQL database
2. `resqvoice-ai-backend` — FastAPI + WebSockets Python Web Service (`alembic upgrade head && uvicorn ...`)
3. `resqvoice-ai-frontend` — React + Vite Static Site (`npm install && npm run build`, SPA rewrite `/* -> /index.html`, `VITE_API_BASE_URL` auto-linked from `resqvoice-ai-backend`)

### Render Blueprint Steps:
1. Push your `main` branch to GitHub (`git push -u origin main`).
2. In the **Render Dashboard**, click **New +** → **Blueprint** and select your GitHub repository.
3. Fill in the prompted `sync: false` environment variables (leave optional ones blank if not used yet):
   - `GEMINI_API_KEY` (optional — falls back to clearly labelled Demo AI Fallback if unset)
   - `FIREBASE_PROJECT_ID`, `FIREBASE_CREDENTIALS_JSON`, and `VITE_FIREBASE_*` (optional if using Firebase Auth)
   - `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (optional for cloud media bucket)
4. Click **Apply** — Render will build the PostgreSQL database, backend API, and frontend static site automatically.

## 6. Deploy Whole Application on Vercel (Single Project)

The root [vercel.json](../vercel.json), [api/index.py](../api/index.py), and [requirements.txt](../requirements.txt) allow deploying both the React frontend and FastAPI REST API in a single Vercel project:

1. Import `Parth2130/resqvoice-ai` in Vercel (`https://vercel.com/new`) with **Root Directory** set to `.` (repository root).
2. Add Environment Variables in Vercel Project Settings:
   - `DATABASE_URL` = External PostgreSQL URL (Supabase/Neon, `?sslmode=require`)
   - `SECRET_KEY` = Random 32+ character secret
   - `ENVIRONMENT` = `production` (or `development` + `ALLOW_DEV_LOCAL_AUTH=true` for demo auth testing)
   - `DEMO_AI_FALLBACK_ENABLED` = `true`
   - `GEMINI_MODEL` = `gemini-4-hydrogen`
   - `GEMINI_API_KEY` = *(optional for live Gemini analysis)*
   - `SUPABASE_URL` & `SUPABASE_SERVICE_ROLE_KEY` = *(recommended for persistent media uploads)*
3. Note: Vercel Serverless Functions do not support persistent WebSockets; the frontend automatically falls back to 15-second REST polling for notifications when WebSockets are unavailable.

## 7. Production Security Checklist

1. Set `ENVIRONMENT=production` and `ALLOW_DEV_LOCAL_AUTH=false`.
2. Configure `DATABASE_URL` with SSL (`?sslmode=require`) when using external Supabase PostgreSQL (Render Postgres is auto-linked via `fromDatabase`).
3. Configure `FIREBASE_CREDENTIALS_JSON` on backend and `VITE_FIREBASE_*` on frontend.
4. Store `GEMINI_API_KEY` and `SUPABASE_SERVICE_ROLE_KEY` exclusively on the backend host.
5. Provision Admin accounts directly via secure DB/Firebase administrative provisioning — public admin registration is blocked.
