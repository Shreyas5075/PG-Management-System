# 0002 — The JWT role claim drives routing, not authorisation

**Decision.** `role` ships as a custom access-token claim so middleware can guard `/owner/*` and `/admin/*` without a DB round-trip, but every RLS policy reads `profiles.role` through a `SECURITY DEFINER` helper instead of the claim.

**Trade-off.** We pay one indexed lookup per policy evaluation to avoid a stale claim silently granting access for up to the token lifetime after a demotion or suspension; the claim's staleness window is documented in the README rather than hidden.
