# riqxa

AI voice agent for appointment-based businesses (Next.js, FastAPI, Gemini, Supabase).

## Overview

RIQXA is a browser-based AI voice and text agent for appointment-based businesses. Visitors can ask questions, check real appointment availability, and book slots, while business owners get an admin dashboard with searchable conversation records, AI summaries, and appointments.

See [docs/PROJECT_CONTEXT.md](docs/PROJECT_CONTEXT.md) for the full project scope and decisions.

## Architecture

Monorepo layout:

- `frontend/` — Next.js (App Router) + React + TypeScript + Tailwind CSS (`pnpm`)
- `backend/` — FastAPI + Uvicorn (`venv`), Gemini (`google-genai`), Supabase client, `slowapi`, `pytest`
- `docs/` — Project documentation and source-of-truth context

Key boundaries:

- The browser handles speech capture/playback (Web Speech API / `SpeechSynthesis`) and never communicates directly with Gemini or database tables.
- The FastAPI backend holds `GEMINI_API_KEY` and `SUPABASE_SERVICE_KEY`, manages visitor session tokens, and executes slot booking against Supabase Postgres.
- The frontend uses the Supabase anon key only for admin authentication.

## Setup

Prerequisites:

- Python 3.12 or 3.13
- Node.js + `pnpm`
- Supabase project and Gemini API key

### Backend

```bash
cd backend
python -m venv .venv
# Windows PowerShell: .venv\Scripts\Activate.ps1
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
```

### Frontend

```bash
cd frontend
pnpm install
```

## Environment variables

Copy `.env.example` to `.env` (and never commit `.env` files).

### Backend (`backend/.env`)

- `GEMINI_API_KEY`
- `GEMINI_MODEL`
- `SUPABASE_URL`
- `SUPABASE_SERVICE_KEY`
- `ADMIN_EMAILS`
- `ALLOWED_ORIGINS`
- `SESSION_SECRET`

### Frontend (`frontend/.env.local`)

- `NEXT_PUBLIC_API_URL`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

## Run locally

Backend (terminal 1):

    cd backend
    py -3.13 -m venv .venv
    .\.venv\Scripts\Activate.ps1
    pip install -r requirements.txt
    Copy-Item .env.example .env
    uvicorn app.main:app --reload --port 8000

Frontend (terminal 2):

    cd frontend
    pnpm install
    Copy-Item .env.example .env.local
    pnpm dev

Open http://localhost:3000. The home page should show "Backend: online".
```

## Deploy

- **Frontend:** Vercel (`frontend/`, `pnpm`, HTTPS enabled)
- **Backend:** Render web service (`backend/`, Python `venv`/pip)
- **Database & Auth:** Supabase (Postgres with RLS enabled + Auth for admin login)

Configure all environment variables in the respective hosting dashboards before deploying.

## Known limits

- **Browser & transport:** Targets desktop Chrome over HTTPS due to Web Speech API (`en-IN`) support requirements.
- **Free-tier constraints:** Built for free tiers (Gemini AI Studio, Render free web service, Supabase free tier), so cold starts and API rate limits apply.
- **MVP scope exclusions:** No RAG, CRM/email integrations, real phone calls, human handoff, sentiment analysis, or appointment cancel/reschedule flows.
