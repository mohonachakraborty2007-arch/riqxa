# RIQXA - Project Context

> One-page source of truth. Paste this at the start of any AI chat about the project. Update it when a decision changes.

## Goal
RIQXA is a browser-based AI voice agent for an appointment-based business. A visitor can ask questions by voice or text and book an appointment from real open slots. The business owner gets an admin dashboard with a searchable record and an AI summary of every conversation.

**Core promise:** it sounds like a helpful support person, never invents availability, and always leaves a clear record.

## Constraints
- Solo build, 7 to 10 days (started 2026-11-15)
- Budget: INR 0 (free tiers only)
- Secrets only in `.env` files, never in Git or the frontend bundle
- Demo target: desktop Chrome, deployed over HTTPS
- Fictional business only: BrightPath Consulting (3 services, opening hours and 10 FAQs live in `backend/app/business_profile.json`)

## Stack
| Layer | Choice |
|---|---|
| Frontend | Next.js (App Router) + React + TypeScript, Tailwind CSS, Recharts, pnpm |
| Backend | Python 3.13 (or 3.12) + FastAPI + Uvicorn, slowapi, pytest |
| LLM | Gemini API (AI Studio free tier) via google-genai; model name in env |
| Speech | Browser Web Speech API (STT) and SpeechSynthesis (TTS) |
| Database / Auth | Supabase Postgres, Supabase Auth (admin only) |
| Hosting | Vercel (frontend), Render free web service (backend) |
| Tools | Git + GitHub, VS Code/Antigravity, Postman |

## MVP scope (Must)
- F1 Capture speech, show live transcript, speak AI replies
- F2 Text input fallback with identical behaviour
- F3 LLM answers FAQs from the business profile and keeps conversation context
- F4 Show open slots from the DB, collect name and contact, book, confirm only after DB success
- F5 Store all conversations and messages; restore after refresh
- F6 AI summary and outcome on conversation end
- F7 Admin login, KPI cards, line chart, recent conversations, appointments list
- F8 Consent gate and privacy page

Should: F9 top-topics bar chart. Could: F10 dark theme toggle.

## Cut list (NOT in this build)
RAG, CRM or email integration, multilingual voice, real phone calls, human handoff, sentiment analysis, real-time analytics, appointment cancel/reschedule, admin editing of the business profile, waveform from real audio, testimonials and pricing pages.

## Architecture rules
1. The browser never talks to Gemini or the database tables. Only the FastAPI backend holds the Gemini key and the Supabase service key.
2. The frontend uses Supabase only for admin login (public anon key).
3. Slots come only from the database. A booking is confirmed only after the DB function succeeds, and the booking card is built from the backend's booking object, never from Gemini's text.
4. Booking is one Postgres function with a row lock, plus a unique constraint on the slot.
5. Row Level Security is on with no public policies.
6. Errors use one shape: `{"error": {"code": "...", "message": "..."}}`.

## Working decisions (confirm or change)
- Anonymous visitors get a signed session token (HMAC with `SESSION_SECRET`) tied to a conversation UUID
- Conversation ends via an End button, a 2-minute idle timeout, or `sendBeacon` on tab close (token in body for that endpoint; idempotent)
- Outcome enum: `active`, `booked`, `resolved`, `unresolved` (booked wins)
- Summary topic enum: hours, pricing, booking, location, other
- Speech recognition language: en-IN
- Mic stops while the AI is speaking

## Environment variables (names only)
- Backend: `GEMINI_API_KEY`, `GEMINI_MODEL`, `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, `ADMIN_EMAILS`, `ALLOWED_ORIGINS`, `SESSION_SECRET`
- Frontend: `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`

## Pages
`/` landing, `/demo` voice demo, `/privacy`, `/admin/login`, `/admin`, `/admin/conversations`, `/admin/conversations/[id]`, `/admin/appointments`

## Design (short)
Mauve and rose palette via CSS variables, light theme first. Headings in Plus Jakarta Sans, body in Inter. Lucide icons. Contrast at least 4.5:1: check the gradient and dark-theme text before use. Animated bars are the signature element (listening vs speaking).

## Phases
0 Scope lock and accounts, 1 Environment and Git, 2 Backend skeleton, 3 Database, 4 Frontend skeleton and API client, 5 LLM chat, 6 Booking tools, 7 Voice, 8 Summary and admin auth, 9 Dashboard, 10 Polish and tests, 11 Deploy.

## Current status
Phase 1 in progress (repo and `.gitignore`).
Phase 2 complete (backend and frontend run and connect). Next: Phase 3 (database).
Phase 3 complete (schema, seed, GET /api/slots). Next: Phase 4 (design system and frontend skeleton).
Phase 4 complete (tokens, fonts, ui components, /styleguide). Next: Phase 5 (LLM chat). Delete /styleguide before deploy.
Phase 5 complete (conversation API, Gemini replies, token auth, rate limits). Next: Phase 6 (booking tools).
Phase 6 complete (slot and booking tools, one booking per conversation, race test). Next: Phase 7 (voice).
Status: Phases 0-8 complete. Next: Phase 9 (admin dashboard UI).
## Phase 7-8 facts (as built)
- Voice demo is at /demo (Next.js). Voice works in desktop Chrome and Edge on localhost or https. Brave and Firefox use typed mode.
- Browser flow: consent -> POST /api/conversations -> messages -> POST /api/conversations/{id}/end.
- Conversation id and session token are kept in localStorage (key riqxa.session). The token is sent as X-Session-Token.
- End saves ended_at, summary, outcome, topic, customer_name and duration_seconds. Gemini is called once per conversation, only on End.
- If Gemini fails or returns invalid JSON, the conversation is saved as outcome "unresolved" with a fallback summary.
- If an appointment exists in the database, outcome is always "booked".
- Outcomes: active, booked, resolved, unresolved. Topics allowed by the database: hours, pricing, booking, location, other.
- Admin API (needs Authorization: Bearer <Supabase access token> and the email in ADMIN_EMAILS):
  GET /api/admin/stats, /api/admin/conversations (status, limit, offset), /api/admin/conversations/{id}, /api/admin/appointments.
  Errors: 401 MISSING_TOKEN or INVALID_TOKEN, 403 NOT_ADMIN, 503 AUTH_UNAVAILABLE.
- Stats use the latest 1000 conversations.
- Supabase Auth admin user is created by hand in the dashboard (no sign-up page).
- Migrations: database/phase8.sql adds the summary columns.
- Tests: 99 passed, 1 skipped.

## Deferred to Phase 10 (polish)
- Landing page, own UI components, animated gradient background (added but not showing), dark theme, clearer "waking up the server" notice.
Status: Phases 0-9 complete. Next: Phase 10 (polish, testing, security).
- Clearer wording for the "waking up the server" notice (it shows after 4 seconds even when only Gemini is slow).
- Optional: auto-end stale conversations so the duration stat stays realistic.

## Phase 9 facts (as built)
- Admin pages live under /admin: /admin/login, /admin (dashboard), /admin/conversations, /admin/conversations/[id], /admin/appointments.
- Sign-in uses Supabase Auth (email and password) in the browser with the public anon key only. The service key is never in the frontend.
- frontend/.env.local needs NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY and NEXT_PUBLIC_API_URL. Restart pnpm dev after changing it.
- Every admin request sends Authorization: Bearer <access token>. The backend verifies it and checks ADMIN_EMAILS. The browser redirect is only for convenience.
- 401 signs the user out. 403 shows "This account is not an admin". Network errors show a "server may be waking up" message with Retry.
- The dashboard has 4 stat cards, a conversations-per-day line chart and a top-topics bar chart (Recharts). Each chart has a hidden table for screen readers. Empty states and skeletons are handled.
- Conversations list: filter by outcome, 10 per page. Detail page shows summary, appointment and full transcript.
- Files: src/lib/supabase.ts, adminApi.ts, adminTypes.ts, format.ts; src/hooks/useAdminSession.ts, useAdminQuery.ts; src/components/admin/*; src/app/admin/*.
- Average duration counts creation to End, so conversations left open for hours inflate it.
- Admin user is created by hand in Supabase (Authentication, Users). No sign-up page.