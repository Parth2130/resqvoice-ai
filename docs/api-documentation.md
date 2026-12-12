# ResQVoice AI — API Documentation

Interactive OpenAPI / Swagger UI is served by FastAPI at `/docs` and `/redoc`.

## Authentication (`/api/auth`)
- `GET /api/auth/config` — Auth mode & Firebase availability
- `POST /api/auth/register` — Citizen or Responder registration (Admin registration disabled publicly)
- `POST /api/auth/login` — Sign in and obtain JWT access token
- `GET /api/auth/me` — Current authenticated user profile
- `POST /api/auth/forgot-password` & `POST /api/auth/reset-password` — Password recovery flow

## Citizen & Incidents (`/api/incidents`)
- `POST /api/incidents` — Submit multipart emergency report (voice, text, images, GPS/manual location)
- `POST /api/incidents/sos` — Trigger confirmed SOS distress report (rate-limited)
- `GET /api/incidents/my` — List current citizen's reports + counts
- `GET /api/incidents/{incident_id}` — Role-scoped incident details
- `GET /api/incidents/{incident_id}/timeline` — Full status history timeline
- `POST /api/incidents/{incident_id}/clarify` — Citizen reply to clarification request
- `PATCH /api/incidents/{incident_id}/cancel` — Cancel pending report
- `GET /api/incidents/track/{incident_code}` — Track by `RQ-YYYY-NNNNN`
- `GET /api/incidents/public-map` — Non-PII map marker feed

## AI Agents & Assistant (`/api/ai`)
- `GET /api/ai/status` — Gemini & 6-agent status (`gemini_live`, `demo_fallback`, `unavailable`)
- `POST /api/ai/analyze/{incident_id}` — Admin triggers/re-runs 6-agent pipeline
- `GET /api/ai/analysis/{incident_id}` — Retrieve persisted AI analysis
- `POST /api/ai/chat` — Multilingual preparedness guidance assistant

## Admin Command Centre (`/api/admin`)
- `GET /api/admin/dashboard` — Live DB KPIs, charts, duplicate & responder counts
- `GET /api/admin/incidents` — Search, filter, sort, paginate all incidents
- `POST /api/admin/incidents/{incident_id}/verify` — Verify incident & approve priority
- `POST /api/admin/incidents/{incident_id}/reject` — Reject with reason
- `POST /api/admin/incidents/{incident_id}/clarification` — Request additional info
- `POST /api/admin/incidents/{incident_id}/close` — Review and close `RESOLVED` incident
- `GET /api/admin/duplicates` & `POST /api/admin/duplicates/{dup_id}/resolve` — Duplicate review (`MARKED_DUPLICATE`, `LINKED`, `KEPT_SEPARATE`)
- `POST /api/admin/assignments` & `POST /api/admin/assignments/{id}/reassign` — Human-approved responder dispatch
- `GET /api/admin/responders`, `PATCH /api/admin/responders/{id}/verify`, `PATCH /api/admin/responders/{id}/active`
- `GET /api/admin/resources`, `POST /api/admin/demo/reset`

## Responder Portal (`/api/responder`)
- `GET /api/responder/assignments` — Responder's authorized assignments only
- `POST /api/responder/assignments/{id}/accept` — Accept assignment
- `POST /api/responder/assignments/{id}/decline` — Decline with reason
- `PATCH /api/responder/assignments/{id}/status` — Update `Responding` → `On Scene` → `Resolved`

## Resources, Notifications, Analytics & Contact
- `GET /api/resources`, `POST /api/resources`, `PUT /api/resources/{id}`, `PATCH /api/resources/{id}/availability`, `DELETE /api/resources/{id}`
- `GET /api/notifications`, `PATCH /api/notifications/{id}/read`, `POST /api/notifications/read-all`
- `WebSocket /ws/notifications?token=...` & `WebSocket /ws/map`
- `GET /api/analytics/summary`, `GET /api/analytics/audit-logs`
- `POST /api/contact`, `GET /api/contact`
