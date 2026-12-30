# BriefReady backend

Express API for Gemini analysis, verification, fallback, coverage, validation, CORS and rate limiting.

## Run

```powershell
Copy-Item .env.example .env
npm install
npm run dev
```

Set `GEMINI_API_KEY` in `.env`. Never place the key in frontend code or environment files.

## Endpoints

- `GET /health`
- `POST /api/analyze`

The API rejects empty/non-string/over-4000-character messages. JSON bodies are limited to 16 KB.

## Checks

```powershell
npm test
npm run typecheck
npm run build
npm start
```
