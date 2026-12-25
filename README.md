# AzubiWay

**AzubiWay** is a free, bilingual **German–Arabic** (`de` LTR / `ar` RTL) web platform founded by **Hamzah Suliman** to help people discover *Ausbildung* vocational training opportunities across all 16 German federal states, understand recognized careers, generate professional German application documents with Arabic guidance, and track their application journey.

No advertisements, subscriptions, or paid memberships.

## Architecture

- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4 (`@custom-variant dark`), responsive LTR/RTL layout with `Plus Jakarta Sans` / `DM Sans` (German) and `Cairo` / `IBM Plex Sans Arabic` (Arabic).
- **Backend**: Express (`server.ts`) serving Vite middlewares in development and static `dist/` + API routes in production.
- **Database & Auth**: Google Firebase Authentication & Cloud Firestore (`ai-studio-f04ac80c-d8db-427e-8e3c-93b78c3f8d03`) with deployed, lint-verified security rules (`firestore.rules`).
- **Live Opportunity Proxy**: `GET /api/jobs/ba-search` queries the public Bundesagentur für Arbeit Jobsuche REST API (`angebotsart=4`). Never fabricates vacancies if unreachable.
- **AI Application Assistant**: Server-side `@google/genai` (`gemini-helium`, `store: false`) powering:
  - `POST /api/ai/anschreiben` — DIN 5008 German cover letters + Arabic explanation & checklist
  - `POST /api/ai/cv-review` — German tabular CV feedback
  - `POST /api/ai/email` — Formal application, inquiry, follow-up, and thank-you emails
  - `POST /api/ai/interview` — Tailored interview Q&A with Arabic coaching
  - `POST /api/ai/translate` — German ↔ Arabic translation with vocational term explanations

## Development & Build

```bash
npm install
npm run dev      # Express + Vite dev server on port 3000
npm run lint     # TypeScript typecheck
npm run build    # Builds frontend to dist/ and backend bundle to dist/server.js
npm start        # Runs production server
```

## Security Highlights

- All Gemini calls run strictly server-side using `process.env.GEMINI_API_KEY`.
- Strict Zero-Trust `firestore.rules` enforce owner isolation on `users`, `applications`, and `documents`, block client role escalation, verify `email_verified == true`, and restrict `opportunities`, `companies`, and `contentReviews` management strictly to verified admins.
- See `DATABASE.md` and `security_spec.md` for full schema and threat model details.
