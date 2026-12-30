# BriefReady

Turns a vague client request into an editable, checkable project brief.

Live: https://briefready-sigma-seven.vercel.app

## Completed features
- Confirmed, Unclear, Missing and Excluded labels
- Quote check against the original message, with source highlighting
- Edit, add and delete requirements
- Deliverables checklist and ranked client questions
- Copy the brief, including the original request
- Email and phone masking in the browser before analysis
- Rule-based fallback if the AI fails
- Input length limit and basic (best-effort) rate limiting

## Technology
Next.js (App Router), React, TypeScript, Tailwind CSS, Google Gemini API
(gemini-3.5-flash-lite) through @google/genai, Zod, Vitest, Vercel.
No database or login. The app does not save client messages; masked text is sent to Gemini.

## Run locally
1. npm install
2. Create .env.local with GEMINI_API_KEY and GEMINI_MODEL
3. npm run dev
4. Tests: npx vitest run

## Limitations
The AI can misread a request, so review every item. Masking does not catch names
or every phone format.

## Planned for Round 3 (not built yet)
1. Negation and "maybe" guard checked in code
2. Missed-text view
3. Hinglish requests, tested separately

## AI tools used
Claude (planning, code and debugging help) and Antigravity (code generation).

## Team
Kabhi Khushi Kabhi Coding: Aniruddh Singh (frontend), Apoorva (backend)



## Changes from the original plan
- Gemini is the AI model used.
- The checklist, client questions and copied brief are built in the browser, so edits show at once.
- Users can add and delete requirements, not only edit them.
- Two sample buttons let judges try the app quickly.
- Requirements are shown in one list with filters instead of separate grouped sections.
