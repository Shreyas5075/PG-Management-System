# Shree Swami Samarth Krupa PG Services

A paying guest accommodation platform. Owners list rooms; seekers search, enquire, book and pay.

**Status: Milestone 1 of 10.** The scaffold, the layering rules that enforce the architecture, the dependency container, and the error taxonomy. No database, no auth, no screens.

---

## Setup

Requires **Node 20.9+** and **TypeScript 5.1+** — both are Next 16 floors, not preferences.

```bash
npm install
cp .env.example .env.local     # fill in the two NEXT_PUBLIC_ values
npm run db:start               # local Supabase (needs Docker)
npm run dev
```

`npm run verify` runs typecheck, lint and tests — the same three gates as CI. `typecheck` runs `next typegen` first, because Next 16 generates the `PageProps` / `LayoutProps` / `RouteContext` helpers that route files are typed against.

### Notes for Milestone 3

Route guards go in **`proxy.ts`**, not `middleware.ts` — Next 16 renamed the file to make its position at the network boundary explicit. Cookie refresh on the Supabase session happens there.

### Environment

| Variable                        | Where it lives             | Notes                                                                        |
| ------------------------------- | -------------------------- | ---------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`      | `.env.local`               | Validated at module load; a missing value fails the build, not a request     |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `.env.local`               | Public by design. RLS is the boundary, not this key                          |
| `SUPABASE_SERVICE_ROLE_KEY`     | Edge Function secrets only | Never in `.env.local`. ESLint fails on the identifier appearing under `src/` |
| `PAYMENT_GATEWAY_*`             | Edge Function secrets only | Milestone 7                                                                  |

---

## Architecture

```
View  →  ViewModel  →  Repository  →  Data source
 .tsx     hook         interface       Supabase client
```

Each layer may import only from the one directly below it.

**View** renders props and fires callbacks. It can be rendered with plain objects and no providers. It never fetches, never imports the Supabase client, and never compares a value against a role or status string.

**ViewModel** is one hook per screen — `usePropertyListViewModel()`. It owns UI state, calls repositories through TanStack Query, and turns domain models into view-ready shapes: `formatRupees(8500)`, `"3 beds left"`, `canApprove: false`. Business rules live here and nowhere else.

**Repository** is an interface per aggregate with a Supabase implementation and an in-memory fake. It returns domain models, never database rows, and converts every driver error into an `AppError` before it escapes.

**Data source** is `src/core/api/`. These are the only files permitted to import `@supabase/supabase-js`.

### Why the fake repositories are in `src/`, not `test/`

`InMemoryPropertyRepository` implements the same interface as the real one, so a contract change breaks its compile. That is the point — a fake that drifts from the interface makes green tests meaningless. It is also what Storybook and local fixture mode use.

### How the boundaries are enforced

`eslint.config.mjs` carries the whole set:

- `import/no-restricted-paths` — zone rules for each illegal edge in the graph, each with a message saying what to do instead.
- `no-restricted-imports` — a flat ban on the Supabase driver, lifted only under `src/core/api/`. Code that needs the `SupabaseClient` _type_ imports it from `@/core/api/supabase/types`, which keeps the ban simple enough to be unarguable.
- `no-restricted-syntax` — bans any identifier matching `/SERVICE_ROLE/i` under `src/`, and, inside `views/`, bans comparison against a domain literal (`'owner'`, `'pending'`, `'ended'`…).

`npm run lint` is a required CI step, so all of this fails a PR rather than a review comment.

### Folder map

```
src/
  app/                          routes; compose features, nothing else
  features/<feature>/
    views/                      .tsx, props in, callbacks out
    viewmodels/                 one hook per screen
    repositories/               interface + Supabase impl + in-memory fake
    models/                     domain types (camelCase, unformatted)
    schemas/                    Zod, shared with edge functions
  core/
    api/                        Supabase clients, edge invoker, error mapping
    di/                         repository container + provider
    errors/                     AppError, ErrorCode, HTTP + i18n key maps
    hooks/  ui/                 generic hooks, design system primitives
  lib/                          pure functions, no imports from core or app
supabase/
  migrations/  functions/  tests/
docs/adr/                       one two-line ADR per trade-off
```

---

## Errors

One error type. `AppError` carries a stable `code`, an HTTP status, and a translation key. Repositories throw it; ViewModels catch it; Views receive `{ code, messageKey }` and never a Postgres string.

Codes are a public contract — they cross the wire in the `{ data, meta, error }` envelope and are asserted on in tests. Renaming one is a breaking change.

`isRetryable(code)` drives the TanStack Query retry predicate, so retry policy is derived from the taxonomy rather than guessed per query. `BOOKING_NO_BEDS_AVAILABLE` will never succeed on retry; `TIMEOUT` might.

---

## Feature specifications

`docs/features/` holds one document per feature area: actors, flow diagram, screen states, endpoints, the policy that carries the weight, and failure modes. Start at [`docs/features/00-index.md`](docs/features/00-index.md), which holds the conventions the rest assume.

These are written ahead of the code on purpose. Three of them, booking, payments and reviews, describe concurrency and policy traps that are cheap to design around now and expensive to discover in Milestone 6.

## Decisions

Every trade-off gets a two-line ADR in `docs/adr/`. So far:

| ADR  | Decision                                                                                      |
| ---- | --------------------------------------------------------------------------------------------- |
| 0001 | Next.js App Router over Vite — SSR detail page and cookie sessions are both hard requirements |
| 0002 | The JWT role claim guards routes; RLS reads `profiles.role` from the table                    |
| 0003 | Amenities normalised for truth, denormalised to a GIN-indexed array for filtering             |
| 0004 | One keyset cursor shape per sort mode; distance cursors encode the origin                     |
| 0005 | "No role conditionals in components" enforced as a literal-comparison ban                     |
| 0006 | CSP deferred to Milestone 3, when `proxy.ts` can mint a nonce                                 |
| 0007 | Baseline on Next 16 — async request APIs, Turbopack, `proxy.ts`                               |

---

## Deliberately not built yet

`database.types.ts` is a stub, replaced wholesale by `npm run db:types` in Milestone 2. The `SupabasePropertyRepository` methods reject with `NOT_IMPLEMENTED` — the class exists so the container is wired end to end and the lint rules have a real file to police. `globals.css` sets only a focus ring and a reduced-motion floor; the palette and type scale are chosen in Milestone 4, alongside screens to apply them to.

## Next

Milestone 2: schema migrations, RLS policies, pgTAP tests, seed data. Stop for review after each milestone.
