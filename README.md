# BriefReady

BriefReady has two independent applications:

- `frontend/` is the Next.js and React user interface.
- `backend/` is the Express API, Gemini integration, validation, and analysis logic.

## Requirements

Install a current Node.js LTS release and npm.

## Start the backend

In a terminal:

```powershell
cd backend
npm install
Copy-Item .env.example .env
```

Edit `backend/.env` and set `GEMINI_API_KEY` to your own Gemini API key. Keep that key in the backend only. Then run:

```powershell
npm run dev
```

The API listens at `http://localhost:5000`. Its health check is `GET http://localhost:5000/health` and returns `{"status":"ok"}`.

## Start the frontend

Open a second terminal:

```powershell
cd frontend
npm install
Copy-Item .env.example .env.local
npm run dev
```

The website opens at `http://localhost:3000` (or `http://localhost:3001` if port 3000 is already in use). Its `NEXT_PUBLIC_API_BASE_URL` setting points to the backend. The backend's comma-separated `FRONTEND_ORIGIN` setting controls which browser origins may call its API; the example allows both local frontend ports.

## Checks

Run backend tests and type checks from `backend/`:

```powershell
npm test
npm run typecheck
```

Run frontend lint and production build from `frontend/`:

```powershell
npm run lint
npm run build
```
