# 0008 — `NEXT_PUBLIC_DATA_DRIVER` fake mode and zero-dependency dynamic map for v1

**Decision.** `publicEnv` validates Supabase URL/anon keys only when `NEXT_PUBLIC_DATA_DRIVER=supabase`, while `fake` mode wires `createSeededFakeRepositories()` on both client and server; the dynamically imported search map renders an interactive coordinate SVG canvas before introducing MapLibre vector tiles.

**Trade-off.** Conditional env validation and a self-contained SVG coordinate canvas let the full UI, SSR detail pages, and offline browser tests run with zero external tiles or database setup, while preserving the exact `PropertyRepository` contract and dynamic bundle boundary (`next/dynamic`) for future MapLibre tile integration.
