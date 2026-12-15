# Everse (experimental)

The live layer behind physical events: attendees join by QR, discover each
other, take part in live activities, and can step into the Spotlight on the
venue screen, always with their consent.

This repository holds the **17 January 2027 pilot** build. The full plan lives
in the project's plan document; decisions that shape the code are in `docs/`.

## Stack

- Next.js 16 (App Router, Cache Components) + TypeScript, Tailwind CSS v4 on
  our own design tokens (`src/design-system/`)
- Supabase: Postgres with row-level security, Auth (email code + Google),
  Realtime (private channels), Storage
- Vitest for unit tests and in-process Postgres (PGlite) for privacy tests

## Getting started

```bash
npm install
cp .env.example .env.local   # fill in Supabase URL and publishable key
npm run dev
```

Database setup and the Supabase settings the pilot needs are in
[docs/supabase-setup.md](docs/supabase-setup.md).

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Local development server |
| `npm run build` | Production build |
| `npm run typecheck` | TypeScript check |
| `npm run lint` | ESLint |
| `npm test` | Unit tests and database privacy tests |

## Layout

```
brand/        logo (empty until chosen), temporary placeholders, usage rules
design/       references, explorations, screenshots (not shipped)
docs/         setup guides and decisions
src/app/      routes: (marketing), (auth), app (attendee), console, e/[code] (QR landing)
src/features/ domain logic per feature (events, profiles, …)
src/components/ ui primitives + per-surface components
src/design-system/ tokens and fonts
src/lib/      Supabase clients, env, security helpers
supabase/     SQL migrations (schema + RLS)
tests/        unit and RLS tests
```

## Brand note

"Everse" is a working name. The wordmark in the UI is a **temporary**
placeholder (see `brand/temporary/README.md`).
