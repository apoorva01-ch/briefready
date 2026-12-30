# BriefReady

**From an unclear client message to a clear, checkable project brief.**

BriefReady has two independent applications:

- **`frontend/`** — Next.js 16 + React 19 + TypeScript + Tailwind CSS user interface.
- **`backend/`** — Express 5 API with Gemini AI integration, validation, quote verification, negation/"maybe" guard, missed-text coverage, Hinglish support, and rule-based fallback.

For detailed Round 2 progress, test evidence, and known limitations, see [docs/ROUND2_PROGRESS.md](docs/ROUND2_PROGRESS.md).

---

## Prerequisites

- Node.js LTS (tested on v24.19.0) and npm
- A Gemini API key (optional for fallback mode, required for live AI analysis)

---

## 1. Run the Backend (`localhost:5000`)

```powershell
cd backend
npm install
Copy-Item .env.example .env
```

Edit `backend/.env` and configure:

```env
GEMINI_API_KEY=your-real-gemini-api-key
GEMINI_MODEL=gemini-3.5-flash-lite
PORT=5000
FRONTEND_ORIGIN=http://localhost:3000,http://localhost:3001
```

> **Security:** Keep `GEMINI_API_KEY` exclusively in `backend/.env`. Never commit `.env` or expose it in the frontend.

Start the backend:

```powershell
npm run dev
```

Verify the health endpoint:

```powershell
Invoke-RestMethod http://localhost:5000/health
```

Expected response shape:

```json
{
  "status": "ok",
  "service": "briefready-backend",
  "aiConfigured": true,
  "model": "gemini-3.5-flash-lite",
  "timestamp": "..."
}
```

---

## 2. Run the Frontend (`localhost:3000`)

Open a second terminal:

```powershell
cd frontend
npm install
Copy-Item .env.example .env.local
npm run dev
```

By default, `frontend/.env.example` sets:

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:5000
```

Open `http://localhost:3000` (or `http://localhost:3001` if port 3000 is already in use). The header badge shows whether the backend and Gemini AI are ready.

---

## 3. Core Workflow

1. Paste an English or Hinglish client message (or click **English sample**, **Negation & maybe**, or **Hinglish sample**).
2. Keep **Mask emails & phone numbers before sending to AI** enabled for privacy by design.
3. Click **Create brief** to run `POST /api/analyze`.
4. Review **Confirmed**, **Unclear**, **Missing**, and **Excluded** requirement cards and filter by status.
5. Click **Highlight source** on any card to locate its verbatim quote inside the original message.
6. Check the **Original message & missed-text view** for sentences not linked to any requirement.
7. Click **Edit** on any card to adjust wording, status, category, or client question (marked **Edited by user**).
8. Verify the dynamically updated **Deliverables checklist** (confirmed items only) and ranked **Client questions**.
9. Click **Copy brief** (or **Preview**) to export the structured brief.

---

## 4. API Reference

| Endpoint | Method | Description |
| --- | --- | --- |
| `/health` | `GET` | Server health, AI configuration flag (boolean only), active model name, and timestamp. |
| `/api/analyze` | `POST` | Accepts `{ "message": "..." }` (max 4,000 chars, 16KB body limit, 10 req/min/IP). Returns `{ items, mode, notice?, coverage, missedCount }`. |

Status codes: `200` (success — `mode: "ai"` or `"fallback"`), `400` (invalid JSON or message), `404` (unknown route), `413` (payload too large), `429` (rate limit exceeded).

---

## 5. Checks & Tests

From `backend/`:

```powershell
npm test
npm run typecheck
npm run build
```

From `frontend/`:

```powershell
npm run lint
npm run build
```

---

## 6. Recommended Git Commit Checkpoints

No commits or pushes are made automatically. Suggested logical checkpoints:

1. `chore: split repo into independent frontend and backend apps`
2. `feat(backend): add negation/maybe guard, missed-text coverage, and Hinglish support`
3. `feat(backend): harden security headers, retries, health check, and payload handling`
4. `test(backend): add unit and API integration tests for reliability and named improvements`
5. `feat(frontend): add editing, missed-text view, checklist, questions, privacy masking, and copy brief`
6. `docs: add Round 2 progress report and updated setup README`

---

## AI tools used

Claude (planning, code and debugging help) and Antigravity (code generation).

## Team

Kabhi Khushi Kabhi Coding: Aniruddh Singh (frontend), Apoorva (backend)
