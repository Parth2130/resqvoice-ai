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

## 5. Production Security Checklist

1. Set `ENVIRONMENT=production` and `ALLOW_DEV_LOCAL_AUTH=false`.
2. Configure `DATABASE_URL` with SSL (`?sslmode=require`) on Supabase PostgreSQL.
3. Configure `FIREBASE_CREDENTIALS_JSON` on backend and `VITE_FIREBASE_*` on frontend.
4. Store `GEMINI_API_KEY` and `SUPABASE_SERVICE_ROLE_KEY` exclusively on the backend host.
5. Provision Admin accounts directly via secure DB/Firebase administrative provisioning — public admin registration is blocked.
