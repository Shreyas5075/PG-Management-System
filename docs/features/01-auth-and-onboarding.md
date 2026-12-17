# 01. Auth and onboarding

Getting a stranger to a usable account, and no further. Becoming an owner is a separate journey. See document 07.

## Actors and trigger

A signed out visitor hits "Continue with Google" from the header, or gets bounced here by a guard when they try to shortlist, enquire or book.

## Preconditions

None. This is the front door.

## Flow

```mermaid
sequenceDiagram
  participant U as Visitor
  participant App as Next.js
  participant SB as Supabase Auth
  participant G as Google
  participant DB as Postgres

  U->>App: Click Continue with Google
  App->>SB: signInWithOAuth, PKCE
  SB-->>U: Redirect to Google
  U->>G: Choose account, consent
  G-->>App: Redirect to /auth/callback with code
  App->>SB: Exchange code for session
  SB->>DB: Insert auth.users row (first time only)
  DB->>DB: Trigger inserts profiles row, role seeker
  SB-->>App: Session set as cookie
  App->>DB: Read profile
  alt full_name or phone missing
    App-->>U: /onboarding
  else complete
    App-->>U: Back to where they started
  end
```

### Steps

1. Visitor clicks the button. We start Supabase OAuth with PKCE.
2. Google handles the account choice. We never see a password.
3. Google redirects to `/auth/callback` with a code.
4. The route handler swaps the code for a session. The session lands in cookies, not `localStorage`.
5. On a genuinely new user, Supabase inserts into `auth.users`. A trigger on that table inserts the matching `profiles` row with `role = 'seeker'`. The app does not create profiles. If it did, a failed insert would leave an account with no profile.
6. We read the profile. Missing `full_name` or `phone` sends them to `/onboarding`.
7. Onboarding collects name and phone, then returns them to the page they came from. We keep that return path in the OAuth state, so a visitor who was shortlisting lands back on the listing and not on the home page.

### Onboarding form

Two fields. Name and phone. Nothing else. Every extra field here costs signups.

Phone is stored but not verified at this stage. Verification only matters for owners, and that happens in document 07.

## Screen states

| Surface | Loading | Empty | Error |
|---------|---------|-------|-------|
| Sign in button | Button disabled with inline spinner | n/a | Inline message under the button, button stays clickable |
| `/auth/callback` | Full page skeleton, no flash of signed out layout | n/a | Card with the reason and a "try again" link back to sign in |
| `/onboarding` | Skeleton on the two inputs | n/a | Field level errors from Zod, plus a form level banner for server failures |

The callback page matters more than it looks. It renders for a second or two and a badly built one flashes the signed out header, which reads as a failed login.

## Session handling

Cookies through `@supabase/ssr`. The server client reads them, `proxy.ts` refreshes them.

No token in `localStorage`. If a token has to live client side it stays in memory and refreshes silently. This is a hard rule in the spec and it is worth honouring, because a token in `localStorage` is readable by any injected script.

## Role guards

`proxy.ts` guards `/owner/*` and `/admin/*`. It reads the role from a custom JWT claim so the guard needs no database round trip.

**The claim guards routes. It does not decide data access.** Every RLS policy reads `profiles.role` through a `SECURITY DEFINER` helper. The reason is staleness: a demoted admin keeps the old claim until the token refreshes, up to an hour. A stale claim showing the wrong navigation is cosmetic. A stale claim passing an RLS check is a breach. See ADR 0002.

## Data and endpoints

| Thing | Where |
|-------|-------|
| Sign in | Supabase Auth client, no endpoint of ours |
| Callback | `/auth/callback` route handler |
| Profile read and update | PostgREST on `profiles`, guarded by RLS |
| Profile creation | Postgres trigger on `auth.users`. Not an endpoint |

No edge function in this flow. Nothing here needs a secret or a transaction.

## Security

`profiles` policy: a user reads and updates only their own row. Admins read all.

The `role` column is not writable by the user. An owner upgrade goes through the edge function in document 07, which is also what writes the audit log entry.

## Failure modes

| What happened | Code | What the user sees |
|---------------|------|--------------------|
| Closed the Google window | `AUTH_SIGN_IN_CANCELLED` | Back on sign in, no scary message. They meant to do that |
| Session expired mid request | `AUTH_SESSION_EXPIRED` | Silent refresh first. Only if that fails do we show a re-auth prompt, keeping their form data |
| Refresh token rejected | `AUTH_REFRESH_FAILED` | Signed out with a short explanation, returned to the same page after signing back in |
| Email already linked to another provider | `AUTH_PROVIDER_ALREADY_LINKED` | Explain which provider owns the email and offer that route. Do not silently merge |
| Profile row missing after sign in | `UNKNOWN` | Generic error, alert to Sentry. This means the trigger failed and it is a bug, not a user problem |

## Fallbacks and extensions

Magic link email is a supported fallback method. Same profile trigger, same onboarding.

The auth repository is an interface. Adding a third provider means one new implementation and zero changes to any View. That is the test of whether the layering is real.

## Open questions

- Do we verify the seeker phone number at all, or only the owner one? Currently only the owner.
- After sign in from a shortlist attempt, do we perform the shortlist automatically or just return them to the page? Leaning towards performing it, since the intent was explicit.
