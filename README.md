# BriefReady

BriefReady turns an English or Hinglish client request into an editable project brief.

## Architecture

- `frontend/`: Next.js 16 / React 19 interface.
- `backend/`: Express 5 API, Gemini integration, fallback rules, verification, CORS and rate limiting.
- Gemini API keys are read only by `backend/.env` and are never sent to the browser.

## Prerequisites

- Node.js 20 LTS or newer
- npm
- A Gemini API key

## Installation

```powershell
cd backend
npm install
Copy-Item .env.example .env
```

Set `GEMINI_API_KEY` in `backend/.env`. Optional values are `GEMINI_MODEL`, `PORT` and `FRONTEND_ORIGIN`.

```text
GEMINI_API_KEY=your-real-backend-key
GEMINI_MODEL=gemini-3.5-flash-lite
PORT=5000
FRONTEND_ORIGIN=http://localhost:3000,http://localhost:3001
```

Then install the frontend:

```powershell
cd ../frontend
npm install
Copy-Item .env.example .env.local
```

The frontend example sets `NEXT_PUBLIC_API_BASE_URL=http://localhost:5000`.

## Run

Terminal 1:

```powershell
cd backend
npm run dev
```

Terminal 2:

```powershell
cd frontend
npm run dev
```

Open `http://localhost:3000`. Health check: `http://localhost:5000/health`.

## Tests and builds

```powershell
cd backend
npm test
npm run typecheck
npm run build

cd ../frontend
npm run lint
npm run build
```

## Round 2 improvements

- Negation and “maybe” guard: tentative text becomes unclear; explicit exclusions become excluded.
- Missed-text view: original sentences are identified as matched, attention, excluded or missed.
- Hinglish support: common Roman-script Hindi words and phrases work alongside English.

See `docs/ROUND2_PROGRESS.md` for progress evidence and known limitations.
