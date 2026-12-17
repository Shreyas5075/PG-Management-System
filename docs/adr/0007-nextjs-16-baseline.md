# 0007 — Baseline on Next.js 16, not 15

**Decision.** Target Next 16 (GA October 2025, current Active LTS): Turbopack is the default bundler, request APIs are async-only, `middleware.ts` is now `proxy.ts`, and `next lint` is gone in favour of calling ESLint directly.

**Trade-off.** A newer baseline than ADR 0001 assumed, but starting on 15 would mean paying the 16 migration during a milestone that has real features in flight rather than during an empty scaffold.
