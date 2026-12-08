<div align="center">

# 🎙️ RIQXA

### An AI voice receptionist that answers, books and reports.

Ask a question out loud, hear the answer, and book a real appointment, all in your browser.
An admin dashboard shows what happened.

![Next.js](https://img.shields.io/badge/Next.js-black?logo=nextdotjs)
![React](https://img.shields.io/badge/React-20232a?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-3178c6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-0f172a?logo=tailwindcss&logoColor=38bdf8)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)
![Python](https://img.shields.io/badge/Python_3.13-3776ab?logo=python&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3ecf8e?logo=supabase&logoColor=white)
![Gemini](https://img.shields.io/badge/Google_Gemini-8e75b2?logo=googlegemini&logoColor=white)
![Tests](https://img.shields.io/badge/tests-103_passing-brightgreen)
![Accessibility](https://img.shields.io/badge/Lighthouse_accessibility-96--100-brightgreen)

[Features](#-features) · [Screenshots](#-screenshots) · [How it works](#-how-it-works) · [Quick start](#-quick-start) · [Tests](#-tests-and-checks) · [Security](#-security)

</div>

---

## 👀 What is it?

RIQXA plays the front desk for a fictional business, **BrightPath Consulting**.
A visitor talks (or types) to it. It answers from the business facts, offers real open time slots,
and books one. When the conversation ends, it saves a short summary, so an admin can review
every chat and booking in one place.

It is a solo project built with a ₹0 budget, using free tiers only.

## ✨ Features

| | |
|---|---|
| 🎤 **Talk or type** | Speak in the browser with no app to install. Typed mode works everywhere. |
| 🧠 **Answers from facts only** | Replies come from the business profile. It says so when it does not know. |
| 📅 **Books real slots** | A booking is confirmed only after the database accepts it. A slot can be booked once, even if two people try at the same time. |
| 📝 **Saved summaries** | Each ended conversation gets a short summary, an outcome and a topic. |
| 📊 **Admin dashboard** | Conversations per day, top topics, transcripts and every booking, behind a login. |
| 🔒 **Privacy first** | Consent before starting. No audio is stored. |

## 📸 Screenshots

<table>
  <tr>
    <td align="center"><b>Voice demo</b><br><img src="docs/screenshots/voice-demo.png" alt="Voice demo" width="420"></td>
    <td align="center"><b>Dashboard</b><br><img src="docs/screenshots/dashboard.png" alt="Admin dashboard" width="420"></td>
  </tr>
  <tr>
    <td align="center"><b>Conversations</b><br><img src="docs/screenshots/conversations.png" alt="Conversations list" width="420"></td>
    <td align="center"><b>Appointments</b><br><img src="docs/screenshots/appointments.png" alt="Appointments list" width="420"></td>
  </tr>
  <tr>
    <td colspan="2" align="center"><b>Admin login</b><br><img src="docs/screenshots/login.png" alt="Admin login page" width="420"></td>
  </tr>
</table>

## 🧩 How it works

```mermaid
flowchart LR
    V[Visitor<br/>browser mic and speaker] -->|text from speech| FE[Next.js frontend]
    FE -->|REST + session token| API[FastAPI backend]
    API -->|prompt + tools| G[Gemini]
    API -->|book_slot RPC| DB[(Supabase Postgres)]
    A[Admin] -->|Supabase login| FE
    FE -->|Bearer token| API
```

- The browser **never** calls Gemini or the database tables directly.
- The backend holds the secret keys. The frontend only has Supabase's public key, used for admin sign-in.
- The assistant can only book through a database function, so it cannot claim a booking that did not happen.
- Admin routes check the login token and an allow-list of admin emails on the server.

## 🛠️ Tech stack

| Part | Tools |
|---|---|
| Frontend | Next.js (App Router), React, TypeScript, Tailwind CSS, Recharts |
| Backend | FastAPI, Python 3.13, slowapi (rate limits), pytest |
| Database and login | Supabase (Postgres, Row Level Security, Auth) |
| AI | Google Gemini (free tier) |
| Voice | Browser Web Speech API (speech recognition and synthesis) |

## 📁 Project structure

```
riqxa/
├── backend/        FastAPI app, tests, business profile (app/business_profile.json)
├── frontend/       Next.js app: landing, /demo, /privacy, /admin
├── docs/           schema.sql, seed.sql, screenshots, PROJECT_CONTEXT.md
└── database/       phase8.sql (run after schema.sql)
```

## 🚀 Quick start

**You need:** Python 3.13 · Node.js 20+ and pnpm · a free [Supabase](https://supabase.com) project · a free Gemini key from [Google AI Studio](https://aistudio.google.com) · Chrome or Edge for voice.

### 1. Database

In the Supabase **SQL Editor**, run these in order:

1. `docs/schema.sql`
2. `docs/seed.sql` (demo appointment slots)
3. `database/phase8.sql`

Then open **Authentication → Users → Add user** and create an admin (email and password).
From **Project Settings → API**, copy the project URL, the `anon` key and the `service_role` key.

### 2. Backend

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
```

Fill in `backend/.env`:

| Variable | Value |
|---|---|
| `GEMINI_API_KEY` | Your Gemini key |
| `GEMINI_MODEL` | The Gemini model name to use |
| `SUPABASE_URL` | Your Supabase project URL |
| `SUPABASE_SERVICE_KEY` | The `service_role` key (secret, backend only) |
| `ADMIN_EMAILS` | Admin email(s), comma separated |
| `ALLOWED_ORIGINS` | `http://localhost:3000` locally |
| `SESSION_SECRET` | A long random string |

```powershell
uvicorn app.main:app --reload
```

Open <http://localhost:8000/health>. It should show `{"status":"ok"}`.

### 3. Frontend

In a second terminal:

```powershell
cd frontend
pnpm install
copy .env.example .env.local
```

Fill in `frontend/.env.local`:

| Variable | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | The public `anon` key |
| `NEXT_PUBLIC_API_URL` | `http://localhost:8000` |

```powershell
pnpm dev
```

### 4. Try it

| Page | What to do |
|---|---|
| <http://localhost:3000> | Landing page |
| <http://localhost:3000/demo> | Accept consent, tap the mic, ask about opening hours or book a slot, then press **End** |
| <http://localhost:3000/admin/login> | Sign in as the admin to see the dashboard |

<details>
<summary><b>💡 Try saying…</b></summary>

- "What are your opening hours?"
- "How much does a consultation cost?"
- "Do you have anything on Monday morning?"
- "Please book it. My name is Asha Rao."

</details>

## ✅ Tests and checks

```powershell
# Backend (virtual environment active)
cd backend
python -m pytest -q

# Frontend
cd frontend
pnpm lint
pnpm build
```

<details>
<summary><b>Dependency checks</b></summary>

```powershell
cd backend
pip-audit -r requirements.txt

cd ..\frontend
pnpm audit --prod
```

</details>

## 🔐 Security

- `backend/.env` and `frontend/.env.local` are git-ignored. Never commit real keys.
- The service key and the Gemini key exist only in the backend.
- Admin API routes verify the Supabase token and the `ADMIN_EMAILS` list on the server.
- Visitor sessions use a hashed token, and requests are rate limited.
- Errors use one consistent format and never expose internals.

## ⚠️ Known limits

- The Gemini free tier has a small daily quota, so replies can be slow or fail when it runs out.
- Voice needs Chrome or Edge. Brave blocks the speech service, and Firefox falls back to typed mode.
- A summary is saved only when the visitor presses **End**.

## 🌍 Deployment

Free tiers only: **Render** (backend), **Vercel** (frontend), **Supabase** (database, already set up).
Do the steps in this order, because each service needs the other's address.

### 1. Backend on Render

1. In Render choose **New → Web Service** and connect this GitHub repo.
2. Set: **Root Directory** `backend` · **Runtime** Python · **Instance type** Free
3. **Build command:** `pip install -r requirements.txt`
4. **Start command:**
   ```
   uvicorn app.main:app --host 0.0.0.0 --port $PORT --proxy-headers --forwarded-allow-ips='*'
   ```
   The two proxy flags make rate limits count each visitor, not Render's proxy.
5. **Health check path:** `/health`
6. Add these environment variables (use new values for production, never reuse a leaked key):

| Variable | Value |
|---|---|
| `PYTHON_VERSION` | `3.13.5` (Render's default Python is newer than the one this project is tested on) |
| `GEMINI_API_KEY` | Your Gemini key |
| `GEMINI_MODEL` | The Gemini model name |
| `GEMINI_FALLBACK_MODEL` | Optional backup model |
| `SUPABASE_URL` | Your Supabase project URL |
| `SUPABASE_SERVICE_KEY` | The `service_role` key (secret) |
| `ADMIN_EMAILS` | Admin email(s), comma separated |
| `SESSION_SECRET` | A new long random string |
| `ALLOWED_ORIGINS` | Set in step 3, after Vercel gives you the address |

   To make a secret: `python -c "import secrets; print(secrets.token_urlsafe(48))"`
7. Deploy, then open `https://<your-service>.onrender.com/health`. It should show `{"status":"ok"}`.

An optional `render.yaml` in the repo root holds the same settings.

### 2. Frontend on Vercel

1. In Vercel choose **Add New → Project** and import this repo.
2. Set **Root Directory** to `frontend`. Vercel detects Next.js and pnpm by itself.
3. Add these environment variables:

| Variable | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | The public `anon` key |
| `NEXT_PUBLIC_API_URL` | The Render address from step 1, with `https://` and no trailing slash |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Optional. Shows the contact form |

4. Deploy and note the Vercel address, for example `https://riqxa.vercel.app`.

### 3. Connect them (CORS)

1. In Render set `ALLOWED_ORIGINS` to the exact Vercel address, with no trailing slash.
2. Redeploy the backend. Environment changes only apply after a redeploy.

### 4. Check it works

- [ ] `https://<render-address>/health` returns `{"status":"ok"}`
- [ ] The Vercel site loads
- [ ] A demo conversation works on the live site, including a booking
- [ ] The browser console (F12) shows no CORS errors
- [ ] Admin sign-in works and the conversation appears in the dashboard

### If something goes wrong

| Problem | Fix |
|---|---|
| First request takes up to a minute | Normal. Render's free tier sleeps when idle |
| CORS error in the console | `ALLOWED_ORIGINS` must match the Vercel address exactly, no trailing slash. Redeploy after changing it |
| Frontend still calls `localhost` | `NEXT_PUBLIC_` variables are fixed at build time. Redeploy the frontend after changing them |
| Build fails on Render | Check `PYTHON_VERSION` is set to `3.13.5` |
| Reply fails with "high demand" | Gemini is overloaded. Retry, or set `GEMINI_FALLBACK_MODEL` |

**Rolling back:** in Render open **Events** or **Deploys** and roll back to the last good deploy. In Vercel open **Deployments**, pick the last good one and choose **Promote to Production**. Or revert the commit in Git and push.

---

<div align="center">

Built by **Mohona Chakraborty** · B.Tech CSE (AI-ML), Sister Nivedita University

</div>
