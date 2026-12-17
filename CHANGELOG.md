# Changelog

All notable changes to Shree Swami Samarth Krupa PG Services (SSSK-PG) will be documented in this file.

## [feature-1-sssk-portal-pivot] - 2026-12-17

### Changed
- Pivoted the home portal (`/`) from a multi-owner marketplace to a dedicated **Shree Swami Samarth Krupa PG Services** experience centered on the Balewadi High Street flagship Boys Wing, with an interactive wing switcher (`Girls Wing · Balewadi Annex`, `Studio Wing · Baner Link Rd`) and zero third-party marketplace listings.
- Added additive SQL migration (`supabase/migrations/202612170002_sssk_pg_beds_and_services.sql` + `.down.sql`) for `branch_label`, `is_flagship`, `nearby_landmarks`, `rooms.room_number`, `property_services` (RLS-enabled), and `sync_room_bed_counts()` trigger keeping `rooms.available_beds` / `total_beds` aligned with individual `beds` rows.
- Added live **Room & Bed Availability Board** (`PgRoomAvailabilityBoard`) showing room numbers, sharing filters (`All`, `Free Beds Only`, `AC`, `Single`, `Double`, `Triple`), individual bed slot statuses (green strictly reserved for free beds), and per-room `Request Free Bed` triggers.
- Added categorized **PG Services & Landmarks** (`PgServicesGrid`) detailing meal/tiffin schedules, fiber Wi-Fi, daily housekeeping, laundry/washing machine, RO water, biometric + CCTV security, power backup, parking, and nearby tech parks.
- Replaced generic Pune/Mumbai multi-owner seed rows in `seedProperties.ts`, `supabase/seed.sql`, and `supabase/tests/0001_browse_rls_and_search.sql` with SSSK-PG wings and per-bed slots, plus unit tests in `usePgPortalViewModel.test.tsx` and `PgPortalView.test.tsx`.

## [feature-1-browse-pgs] - 2026-12-17

### Added
- Database migration (`supabase/migrations/202612170001_feature_1_browse_schema.sql`), paired down migration (`supabase/migrations_down/`), `supabase/config.toml`, `supabase/seed.sql` (launch property on Balewadi High Street, Pune + 9 Pune/Mumbai PGs + 1 draft listing), and pgTAP test suite (`supabase/tests/0001_browse_rls_and_search.sql`).
- Keyset-paginated `search_properties` SQL RPC across 5 sort modes (`relevance`, `rent_asc`, `rent_desc`, `distance`, `rating_desc`) with PostGIS, GIN `amenity_codes`, and `tsvector` indexes, plus Supabase Edge Function `supabase/functions/api/index.ts` (`GET /api/v1/properties/search` with `ETag`/`Cache-Control`).
- Shared Zod contracts (`src/features/properties/schemas/propertySearchSchema.ts`) and typed `database.types.ts` aligned with the schema.
- `NEXT_PUBLIC_DATA_DRIVER=fake|supabase` support in `src/core/api/supabase/env.ts` and `src/core/di/` (`RepositoryProvider`, `createSeededFakeRepositories`, `getServerRepositories`).
- Complete `InMemoryPropertyRepository` (with keyset cursors, filters, Haversine distance, and draft hiding) and `SupabasePropertyRepository` (edge search + PostgREST embedded select + signed image URLs + phone-free owner card RPC).
- i18n dictionary (`src/core/i18n/`), Indigo + Marigold/Saffron design tokens (`src/app/globals.css`, reserving green exclusively for free-bed pips), and shared UI primitives (`src/core/ui/`).
- Browse PGs (`/`) and SSR Property Detail (`/pg/[slug]`) with JSON-LD, OpenGraph metadata, lazy map/reviews boundaries, `"Not rated yet"` for unrated PGs, and 404 handling for draft/missing listings.
- Unit tests across repositories, schemas, ViewModels, Views, and core infrastructure (14 test files, 60 tests), plus ADR 0008.

### Open / Pending External Environment
- Live Postgres execution (`supabase start`, `supabase db reset`, `supabase test db` pgTAP) is pending Docker Desktop startup and Supabase CLI installation on the host.

## [milestone-1] - 2026-12-17

- Unpacked verified Milestone 1 scaffold (Next.js 16, Supabase SSR, TanStack Query, ErrorCode/AppError taxonomy, MVVM ESLint boundaries, Vitest, pgTAP layout, ADRs, and feature specifications).
- Pinned `tailwindcss` and `@tailwindcss/postcss` to `~4.2.4` so `@tailwindcss/node` resolves CommonJS-compatible `magic-string@0.30.x` on Node 22.11.0 (keeping `"engines": { "node": ">=20.9" }` intact).
