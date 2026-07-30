# ReviewStack

AI-assisted resume review with evidence — humans make the hiring call.

## Stack

- Next.js 15 (App Router) + TypeScript + Tailwind 4
- Clerk (Google / Microsoft)
- Convex (backend, realtime, storage)
- Paddle (billing — later milestone)

## Specs

See [`CONTEXT.md`](./CONTEXT.md) and [`docs/`](./docs/).

## Setup

1. `npm install`
2. Copy `.env.example` → `.env.local` and fill Clerk keys.
3. `npx convex dev` — create/link a Convex project; set `NEXT_PUBLIC_CONVEX_URL`.
4. In Clerk: create a JWT template named **`convex`**, then set `CLERK_JWT_ISSUER_DOMAIN` on the Convex deployment (and optionally in `.env.local` for docs).
5. Enable Google + Microsoft in Clerk.
6. Set `OPENAI_API_KEY` on the Convex deployment before scoring/rubric generation works (otherwise fallback rubrics are used).
7. `npm run dev` (or `npm run dev:next` + `npx convex dev` in two terminals).

Local app typically runs at `http://localhost:3001` if port 3000 is busy.

## Current milestone

- Account bootstrap + Overview shell
- Create job → AI rubric generation (with fallback) → confirm
- Batch upload PDF/DOCX → parse → score → candidates + evidence panel + human review
- CSV export, notifications, demo workspace, Settings delete, Paddle webhook stub

Set `OPENAI_API_KEY` on the Convex deployment before scoring/rubric generation works.
