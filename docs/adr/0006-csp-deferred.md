# 0006 — CSP deferred to the proxy milestone

**Decision.** `next.config.ts` ships HSTS, `X-Frame-Options`, `nosniff`, Referrer-Policy and Permissions-Policy now; `Content-Security-Policy` is added in Milestone 3 alongside `proxy.ts` (Next 16's rename of `middleware.ts`), which is what can mint a per-request nonce.

**Trade-off.** A window with no CSP during scaffold and schema work, accepted because a static CSP loose enough to allow Next's inline bootstrap script would give false assurance and likely never be tightened.
