# BriefReady

**From an unclear client message to a clear, checkable project brief.**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

BriefReady turns vague English and Roman-script Hinglish client messages into structured, editable project requirements that you can check against the original text.

## Contents

[Problem](#problem-statement) · [Solution](#our-solution) · [Features](#key-features) · [Tech stack](#technology-stack) · [Architecture](#system-architecture) · [Folder structure](#folder-structure) · [Setup](#getting-started) · [How it works](#how-it-works) · [API](#api-documentation) · [Testing](#testing) · [Security](#security-and-privacy) · [Limitations](#current-limitations) · [Roadmap](#future-improvements) · [Team](#team-and-contributing) · [License](#license)

## Problem Statement

Client requirements often arrive as short, informal messages: "make it modern", "maybe a blog later", "payment nahi chahiye". Freelancers and small teams then guess, and those guesses become scope creep, rework and disputes.

## Our Solution

BriefReady does more than summarise. It separates what the client **confirmed**, what is **unclear**, what is **excluded** and what is **missing**, ties extracted items to quotes from the message, and shows which sentences were not matched to anything.

## Key Features

| Feature | What it does |
|---|---|
| English and Hinglish input | Accepts messages up to 4,000 characters |
| AI extraction | Uses Google Gemini to produce requirement items |
| Status classification | Confirmed, Unclear, Excluded or Missing |
| Quote verification | Items whose quote is not found in the message lose the quote and go through the guard as Unclear |
| Negation and tentative guard | Rule-based check for words such as "maybe", "shayad", "do not", "nahi" |
| Missing information | Flags pages, features, deadline, content, budget and definition of done |
| Source coverage | Marks each sentence and counts unmatched ones |
| Editable cards | Change the detail, status, category or question |
| Deliverables checklist | Lists confirmed items only |
| Client questions | Ordered by priority (P1 first) |
| Preview and copy | Plain-text brief, ready to paste |
| Privacy masking | Masks emails and phone numbers in the browser (on by default) |
| Fallback mode | Basic rule-based result when Gemini is unavailable |

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | Next.js 16, React 19, TypeScript, Tailwind CSS 4 |
| Backend | Node.js, Express 5, TypeScript |
| AI | Google Gemini API via `@google/genai` |
| Validation | Zod |
| Configuration | dotenv |
| Testing | Vitest (backend) |

## System Architecture

```mermaid
flowchart TD
    U[User] --> F[Next.js frontend :3000]
    F -->|optional PII masking| A[POST /api/analyze]
    subgraph B[Express backend :5000]
        A --> V[Rate limit and input checks]
        V --> G{Gemini analysis succeeds?}
        G -->|Yes| Z[Zod validation] --> Q[Quote verification and guard]
        G -->|No| R[Rule-based fallback]
        Q --> M[Add missing categories]
        R --> M
        M --> C[Sentence coverage]
    end
    G <--> AI[Google Gemini API]
    C --> F
    F --> O[Editable cards, checklist, brief]
```

## Folder Structure

The frontend and backend are independent applications, each with its own dependencies.

```text
briefready/
├── frontend/
│   ├── src/
│   │   ├── app/               # layout.tsx, page.tsx, globals.css
│   │   ├── components/        # RequirementCard, SourceCoveragePanel,
│   │   │                      # BriefSummaryPanel, StatusBadge
│   │   └── utils/analyze.ts   # API calls, masking, brief formatting
│   ├── .env.example
│   ├── eslint.config.mjs
│   ├── next.config.ts
│   ├── package.json
│   └── tsconfig.json
├── backend/
│   ├── src/
│   │   ├── server.ts          # Express app, CORS, /health
│   │   └── routes/analyze.ts  # POST /api/analyze
│   ├── lib/                   # ai, validate, verify, guard, gaps,
│   │                          # coverage, fallback, types and tests
│   ├── .env.example
│   ├── package.json
│   ├── tsconfig.json
│   └── README.md
├── docs/                      # Progress notes
├── public/                    # Static SVG assets
├── AGENTS.md
├── LICENSE
└── README.md
```

## Getting Started

### Prerequisites

- Node.js LTS (project notes report testing on v24.19.0) and npm
- Git
- A Gemini API key (without one, the app runs in fallback mode)

### 1. Clone

```bash
git clone https://github.com/apoorva01-ch/briefready.git
cd briefready
```

### 2. Backend (terminal 1)

```bash
cd backend
npm install
cp .env.example .env        # PowerShell: Copy-Item .env.example .env
```

Edit `backend/.env`:

```env
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite
PORT=5000
FRONTEND_ORIGIN=http://localhost:3000,http://localhost:3001
```

```bash
npm run dev
```

The API runs at `http://localhost:5000`.

### 3. Frontend (terminal 2)

From the repository root:

```bash
cd frontend
npm install
cp .env.example .env.local  # PowerShell: Copy-Item .env.example .env.local
npm run dev
```

`frontend/.env.local` contains:

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:5000
```

Open `http://localhost:3000`. Keep both terminals running. The badge at the top right shows whether the API and Gemini key are detected.

### Production build

Run in each folder:

```bash
npm run build
npm start
```

The frontend build downloads Google Fonts (Geist), so it needs internet access.

## How It Works

1. Paste a client message, or pick one of the three sample requests.
2. If masking is on, emails and phone numbers are replaced in the browser.
3. The backend applies the rate limit and validates the input.
4. Gemini returns items (20-second timeout, up to 2 attempts for retryable errors).
5. The backend validates the output, verifies quotes and applies the guard.
6. Missing categories and sentence coverage are calculated.
7. You review and edit the cards, tick deliverables and copy the brief.

## API Documentation

Base URL: `http://localhost:5000`

### `GET /health`

```bash
curl http://localhost:5000/health
```

```json
{
  "status": "ok",
  "service": "briefready-backend",
  "aiConfigured": true,
  "model": "gemini-3.5-flash-lite",
  "timestamp": "2026-12-30T10:00:00.000Z"
}
```

`aiConfigured` only means a key is set, not that it is valid.

### `POST /api/analyze`

```bash
curl -X POST http://localhost:5000/api/analyze \
  -H "Content-Type: application/json" \
  -d '{"message":"Login nahi chahiye. Website jaldi chahiye."}'
```

Response in fallback mode (`items` shortened here):

```json
{
  "items": [
    {
      "id": "fallback-2",
      "category": "features",
      "detail": "Explicitly excluded: \"Login nahi chahiye\"",
      "label": "excluded",
      "quote": "Login nahi chahiye",
      "question": null,
      "priority": 1
    }
  ],
  "mode": "fallback",
  "notice": "AI is unavailable, so this is a basic rule-based result.",
  "coverage": [
    { "id": "seg-1", "text": "Login nahi chahiye.", "status": "excluded", "itemIds": ["fallback-2"] },
    { "id": "seg-2", "text": "Website jaldi chahiye.", "status": "attention", "itemIds": ["fallback-1"] }
  ],
  "missedCount": 0
}
```

| Field | Values |
|---|---|
| `mode` | `ai` or `fallback` |
| `label` | `confirmed`, `unclear`, `excluded`, `missing` |
| `category` | `pages`, `features`, `content`, `deadline`, `budget`, `done`, `other` |
| `priority` | `1`, `2`, `3` |
| `coverage[].status` | `confirmed`, `attention`, `excluded`, `missed` |
| `guardNote` | Optional; explains a change made by verification or the guard |

| Status code | Meaning |
|---|---|
| 400 | Invalid JSON, or message empty, missing or over 4,000 characters |
| 404 | Unknown route |
| 413 | Body over 16 KB |
| 429 | More than 10 requests per minute from one IP |
| 500 | Unexpected server error |

A Gemini failure does not return an error status: the response is `200` with `mode: "fallback"`.

## Testing

```bash
cd backend
npm test            # Vitest: 14 tests in 7 files
npm run typecheck
npm run build
```

```bash
cd frontend
npm run lint
npm run build
```

The frontend has no automated tests.

## Security and Privacy

- The Gemini key stays in `backend/.env`, which Git ignores.
- CORS is limited to the origins in `FRONTEND_ORIGIN`. It does not block non-browser clients.
- The backend limits body size, message length and request rate, and sets basic security headers.
- There is no database; the app does not save messages.
- Messages are sent to Google Gemini in AI mode. Masking covers only emails and phone-like numbers, so remove names and other confidential details yourself.

## Current Limitations

- In AI mode, undecided wording anywhere in a message (for example "not sure" or "decide nahi") marks confirmed items throughout the brief as Unclear, not only the related one.
- Fallback mode finds only a fixed set of vague words and exclusion phrases; it does not extract confirmed features.
- Sentence splitting is heuristic and can mis-split abbreviations or unpunctuated chat text.
- Rate limiting is in memory and trusts forwarded-IP headers, so it can be bypassed.
- No authentication, saved history or PDF export.
- Accuracy has not been benchmarked.

## Future Improvements

- Limit the undecided-wording check to the matching clause.
- Build an English and Hinglish evaluation set.
- Add browser end-to-end tests and an accessibility review.
- Deploy frontend and backend.
- Add saved projects and file export.

## Team and Contributing

Maintained by [Apoorva Chhabra](https://github.com/apoorva01-ch) and built as a hackathon project.

To contribute: fork the repository, create a branch, run the checks above and open a pull request.

## License

[MIT](LICENSE) © 2026 Apoorva Chhabra
