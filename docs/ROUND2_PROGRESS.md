# BriefReady — Round 2 Progress Report

**Team:** Kabhi Khushi Kabhi Coding  
**Members:** Aniruddh Singh (Frontend) · Apoorva (Backend)  
**Tagline:** *From an unclear client message to a clear, checkable project brief.*

---

## 1. Original Project Objectives (from Round 1 Plan)

Freelancers and small development teams routinely receive incomplete or vague client messages (e.g., *"Build a modern website quickly"*), leading to guessed requirements, scope creep, and avoidable rework.

BriefReady's objective is to turn a single pasted client request into a **verifiable, editable project brief** without inventing unstated facts:

- Separate **Confirmed**, **Unclear**, **Missing**, and **Excluded** items.
- Verify every AI quote verbatim against the original client message.
- Keep the user in control: edit any item, track confirmed deliverables, ask ranked client questions, and copy the finished brief.
- Never silently invent pages, features, budgets, or deadlines.
- Keep API keys strictly on the server and minimize personal data sent to the AI.

---

## 2. Architecture Evolution

| Stage | Structure |
| --- | --- |
| **Round 1 Plan / Initial repo** | Single Next.js App Router app (`src/app/api/analyze/route.ts` + `lib/`). |
| **Current Round 2 setup** | Two independent applications: **`frontend/`** (Next.js 16.5.3 + React 19.3.1 + Tailwind CSS 4) and **`backend/`** (Express 5 + TypeScript + `@google/genai` + Zod). |

### Request & Verification Pipeline

```text
User browser (frontend, localhost:3000)
  ├─ Optional client-side privacy masking (emails & phone numbers)
  └─ POST /api/analyze  ──►  Express backend (localhost:5000)
                               ├─ Security headers + CORS allowlist + 16kb JSON limit
                               ├─ IP rate limiting (10 req / 60s) + input check (max 4,000 chars)
                               ├─ Gemini AI (model from GEMINI_MODEL, default gemini-3.5-flash-lite)
                               │    ├─ 20s AbortController timeout
                               │    ├─ Smart retry (max 2 attempts, transient errors only)
                               │    └─ Zod output schema recovery
                               ├─ Fallback rule-based analyzer (if AI fails) — English + Hinglish
                               ├─ Verbatim quote verifier (`lib/verify.ts`)
                               ├─ Negation & "maybe" guard (`lib/guard.ts`) — English + Hinglish
                               ├─ Fixed-list gap detector (`lib/gaps.ts`)
                               └─ Sentence coverage / missed-text builder (`lib/coverage.ts`)
```

---

## 3. Completed Milestones

### Backend (`briefready/backend/`)
- [x] Independent Express 5 server (`src/server.ts`) with `createApp()` factory for testability.
- [x] Security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `x-powered-by` disabled).
- [x] Configurable CORS allowlist via `FRONTEND_ORIGIN`.
- [x] Health endpoint `GET /health` returning `{ status: "ok", service, aiConfigured, model, timestamp }` (no secrets exposed).
- [x] Strict request validation (`lib/validate.ts`): trims input, rejects empty/non-string/>4,000 chars, returns `400`; `413` on oversized JSON body (`>16kb`); `404` JSON on unknown routes.
- [x] Rate limiting (`10` requests per `60s` per IP) returning `429`, with expired-bucket pruning so memory stays bounded.
- [x] Real Gemini AI integration (`lib/ai.ts`) with safe failure diagnostics (`missing_api_key`, `invalid_api_key`, `model_unavailable`, `quota_or_billing`, `request_timeout`, `network_error`, `invalid_response_format`, `api_error`) that never log raw error messages or API keys.
- [x] Smart retry logic: retries transient errors (`request_timeout`, `network_error`, `invalid_response_format`, 5xx `api_error`) once with brief backoff; skips retrying non-retryable errors (`missing_api_key`, `invalid_api_key`, `model_unavailable`, `quota_or_billing`).
- [x] **Improvement 1:** Negation & `"maybe"` guard (`lib/guard.ts`) with clause splitting, benign-negation exemptions (`"don't forget"`), undecided-vs-excluded separation, and transparent `guardNote` metadata.
- [x] **Improvement 2:** Missed-text coverage builder (`lib/coverage.ts`) returning sentence-level `coverage` (`confirmed`, `attention`, `excluded`, `missed`) and `missedCount`.
- [x] **Improvement 3:** Hinglish (Roman-script mixed Hindi-English) support across Gemini system instructions, fallback rules (`lib/fallback.ts`), and the negation/tentative guard (`lib/guard.ts`).

### Frontend (`briefready/frontend/`)
- [x] Connected to backend via `NEXT_PUBLIC_API_BASE_URL` (`src/utils/analyze.ts`), with live backend health badge (`GET /health`).
- [x] Input form with character counter (`X / 4000`), clear button, and **3 sample buttons** (English, Negation & maybe, Hinglish).
- [x] Client-side privacy toggle masking email addresses and phone numbers before sending to the API.
- [x] Loading state, clear error messages (unreachable backend vs validation vs rate limit), and fallback-mode notice.
- [x] Summary bar with analysis mode badge (`Verified AI (Gemini)` vs `Fallback (rule-based)`), counts, and label filter pills (`All`, `Confirmed`, `Unclear`, `Missing`, `Excluded`).
- [x] Editable requirement cards (`src/components/RequirementCard.tsx`): edit detail, label, category, and question; marks edited items `"Edited by user"`; displays `guardNote` when code adjusted a label; click any quote to highlight it in the original message.
- [x] Original message & missed-text view (`src/components/SourceCoveragePanel.tsx`): toggle between **Sentence view** (`Matched`, `Needs attention`, `Excluded`, `Missed text`) and **Full text** highlight mode; dynamically reflects user edits.
- [x] Deliverables checklist (derived **only** from `confirmed` items; updates live on edit), ranked client questions (`P1` → `P2` → `P3`), and **Copy brief** button with clipboard fallback and preview (`src/components/BriefSummaryPanel.tsx`).
- [x] Responsive two-column layout preserving the existing BriefReady slate & blue branding.

---

## 4. The Three Named Improvements

| # | Improvement | What Changed | Automated Test Coverage |
| --- | --- | --- | --- |
| 1 | **Negation & "maybe" guard** | `backend/lib/guard.ts` runs automatically inside `verifyItems()`. Splits sentences into clauses (including `and no`, `without`, `lekin`, `aur nahi`), protects benign phrases (`"don't forget"`), keeps undecided phrasing (`"not sure"`, `"decide nahi hua"`) as `unclear`, downgrades tentative words (`"maybe"`, `"shayad"`, `"baad mein"`) to `unclear`, and marks explicit negations (`"do not include"`, `"nahi chahiye"`, `"mat daalna"`) as `excluded`. Attaches a visible `guardNote` on each adjusted card. | `lib/guard.test.ts` (9 tests), `lib/verify.test.ts` (2 tests) |
| 2 | **Missed-text view** | `backend/lib/coverage.ts` splits the submitted message into sentences and tags each as `confirmed`, `attention`, `excluded`, or `missed` based on linked item quotes (never inventing requirements). Rendered in `SourceCoveragePanel.tsx` with clickable sentence/quote cross-highlighting and a count of unmatched sentences. | `lib/coverage.test.ts` (3 tests), `lib/api.test.ts` integration check |
| 3 | **Hinglish request support** | Updated `SYSTEM_INSTRUCTION` in `backend/lib/ai.ts`, expanded `backend/lib/fallback.ts` with Hinglish vague/tentative/exclusion rules (`jaldi`, `shayad`, `baad mein`, `achha`, `badiya`, `thoda`, `dekh lenge`, `nahi chahiye`, `mat daalna`), and added Hinglish cues to `backend/lib/guard.ts`. Added a one-click **Hinglish sample** button in the UI. | `lib/guard.test.ts`, `lib/fallback.test.ts`, `lib/api.test.ts` |

---

## 5. Testing Evidence

All automated checks below were executed and passed in this session:

- **Backend unit & integration tests (`cd backend && npm test`):**
  - `lib/ai.test.ts` — 6 passed (missing key, safe diagnostics, status classification, timeout/network/syntax errors, transient retry success, non-retryable auth/quota skip)
  - `lib/api.test.ts` — 6 passed (`/health` + security headers, CORS allow/block, `400` empty/invalid JSON, `413` payload too large, fallback + coverage + `429` rate limit, `404` unknown route)
  - `lib/coverage.test.ts` — 3 passed (sentence splitting, confirmed/attention/excluded/missed classification, ignoring null quotes)
  - `lib/fallback.test.ts` — 8 passed (6 original English rules + Hinglish rules + English exclusion phrases)
  - `lib/guard.test.ts` — 9 passed (English tentative, English negation, clause separation, `without` separation, undecided phrasing, benign `"don't forget"`, Hinglish tentative/negation/undecided)
  - `lib/validate.test.ts` — 4 passed (input checks, trimming & max length, rate limiter window, Zod schema recovery)
  - `lib/verify.test.ts` — 2 passed (quote verification + automatic guard invocation)
  - **Total: 7/7 test files, 38/38 tests passed.**
- **Backend typecheck (`cd backend && npm run typecheck`):** Passed with 0 errors.
- **Backend build (`cd backend && npm run build`):** Passed with 0 errors.
- **Frontend lint (`cd frontend && npm run lint`):** Passed with 0 errors.
- **Frontend production build (`cd frontend && npm run build`):** Passed (Next.js 16.5.3 Turbopack, static prerendered `/` and `/_not-found`).
- **Live Gemini API smoke test (`analyzeWithAI`):** Verified real Gemini API call succeeded and returned 4 properly categorized items (`confirmed`, `confirmed`, `unclear`, `excluded`) for the English sample.

### Not Yet Executed in This Session
- Live end-to-end **browser UI walkthrough** (clicking through all 3 samples, editing, checklist toggle, Copy Brief) against running `localhost:5000` + `localhost:3000`.
- Live **Gemini AI** smoke test on the new **Hinglish** and **Negation & maybe** prompts (the previous attempt to run with elevated network access was canceled during environment restart).
- Formal 20-message evaluation benchmark (15 English + 5 Hinglish) with dual human-scored answer keys from the Round 1 plan.

---

## 6. Known Limitations

1. **In-memory rate limiting:** Resets when the backend restarts and is single-instance only (no Redis store yet).
2. **Sentence-splitting heuristic:** Abbreviations (e.g., `"e.g."`, `"Dr."`) or unpunctuated chat messages run together may be grouped into one segment in the missed-text view.
3. **Rule-based fallback depth:** Without Gemini, fallback mode detects common English/Hinglish vague terms, tentative wording, and exclusion phrases, and reports missing categories — it does not extract arbitrary confirmed features.
4. **No persistence / auth by design:** Client messages are never stored in a database; refreshing the browser clears the draft brief.
5. **Working tree restructure uncommitted:** The migration from root Next.js into `backend/` and `frontend/` is currently uncommitted in Git.

---

## 7. Next Development Steps (Post–Round 2)

1. Run the live browser walkthrough and live Gemini Hinglish test; capture screenshots/results for judges.
2. Score the planned **20-message benchmark** (15 English + 5 Hinglish) plus 10 holdout messages and record precision/recall metrics.
3. Add deployment configuration (hosted frontend + hosted backend) and confirm production CORS origins.
4. Add lightweight keyboard-navigation and contrast accessibility audit (WCAG 2.2 basics).
5. Commit the clean directory restructure and Round 2 changes in logical checkpoints (see `README.md`).
