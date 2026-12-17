# 0001 — Next.js App Router over Vite + React Router

**Decision.** Next.js App Router, because Section 10 requires a server-rendered property detail page with JSON-LD and dynamic OG images, and Section 6 requires cookie-based sessions on SSR.

**Trade-off.** Vite would give a faster dev loop and a simpler mental model, but both SSR requirements would have to be rebuilt by hand, and the auth cookie plumbing is the part most likely to be got subtly wrong.
