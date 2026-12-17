# 07. Owner onboarding and KYC

Turning a seeker into an owner. Deliberate, never automatic, and the only path that changes a role.

## Actors and trigger

A signed in seeker clicks "List your PG". An admin later reviews what they submitted. See document 10.

## Preconditions

Signed in with a complete seeker profile. Anyone can start this.

## Flow

```mermaid
flowchart TD
  A[List your PG] --> B{Signed in?}
  B -->|no| C[Sign in first]
  B -->|yes| D[Explain what is needed and how long it takes]
  D --> E[Phone OTP]
  E -->|verified| F[Upload ID document]
  E -->|failed 3 times| G[Cool down, then retry]
  F --> H[Validate MIME type and size, signed upload URL]
  H --> I[Submit KYC]
  I --> J[Role becomes owner, verification pending_review]
  J --> K[Can create properties as draft]
  K --> L[Admin reviews]
  L -->|approved| M[Properties can go active]
  L -->|rejected| N[Reason shown, resubmit allowed]
```

### Steps

1. **Set expectations first.** One screen listing what is needed, roughly how long approval takes and what they can do while waiting. People abandon KYC when it feels open ended.
2. **Phone OTP.** Six digits, resend after thirty seconds, three attempts then a cool down.
3. **ID document.** MIME type and size validated before the upload starts, not after. Uploading eight megabytes on mobile data and then being told the format is wrong is a way to lose an owner.
4. **Submit.** Role becomes `owner`, verification state becomes `pending_review`.
5. **Wait, but not idly.** They can create properties in `draft` immediately. This matters: an owner who has to wait for approval before typing anything usually does not come back.
6. **Admin decides.** Approved means properties can be published. Rejected means a reason and a resubmit path, never a dead end.

## Why draft access during review

Two things are being checked and they are independent. KYC verifies the person. Property review checks the listing. Letting someone build a listing while their identity is checked shortens the path to a live PG without weakening either check, since nothing can go `active` until both pass.

## Upload handling

```mermaid
sequenceDiagram
  participant O as Owner
  participant App
  participant EF as Edge function
  participant ST as Storage

  O->>App: Choose file
  App->>App: Check type and size client side
  App->>EF: POST /api/v1/media/sign-upload
  EF->>EF: Verify caller, re check type and size
  EF->>ST: Mint signed upload URL, short TTL
  EF-->>App: URL
  App->>ST: Upload directly
  App->>EF: POST /api/v1/owner/verify with the path
```

The client side check is for speed. The edge function check is the real one. A client check alone is a suggestion.

The file goes straight to storage and never through our function, which keeps the function fast and off the hook for large payloads.

## Storage

Private bucket. ID documents are read by admins only, through short TTL signed URLs, and every read is logged.

This is the most sensitive data in the product. It gets the strictest handling and a retention policy: delete the document a fixed period after verification completes, keeping only the decision.

## Screen states

| Surface | Loading | Empty | Error |
|---------|---------|-------|-------|
| OTP entry | Button spinner, inputs locked | n/a | "Incorrect code" with attempts left shown |
| Resend | Countdown on the button | n/a | Inline failure message |
| Upload | Real progress bar, not a spinner | Dropzone with accepted formats and the size cap stated | Reason plus a retry that keeps the chosen file |
| Verification status | Skeleton card | n/a | Retry |
| Pending review | Not a loading state. A real page saying what happens next and when | n/a | n/a |

A progress bar during upload is not decoration. Uploads on mobile data are slow and a spinner with no progress reads as frozen.

## Data and endpoints

| Endpoint | Type | Why |
|----------|------|-----|
| `POST /api/v1/media/sign-upload` | Edge function | Mints a signed URL, so it needs the service role |
| `POST /api/v1/owner/verify` | Edge function | Role change, audit write, multi step |
| Verification status | PostgREST | Plain read behind RLS |

Tables: `profiles` for `role` and `is_verified`, a KYC submissions table, `audit_log`.

Phone OTP goes through Supabase Auth phone verification rather than a hand rolled implementation.

## Security

- **The role change happens server side only.** No client write to `profiles.role` is permitted by any policy. This is the whole point of the flow.
- Every submission and decision writes to `audit_log` with actor, action and diff.
- Upload endpoints are rate limited per user and per IP.
- The ID document path is never returned to any client except an admin.
- MIME type is validated against actual file content, not the extension. A `.pdf` suffix on an executable is not a PDF.

## Failure modes

| What happened | Code | What the user sees |
|---------------|------|--------------------|
| Wrong OTP | `VALIDATION_FAILED` | Inline, attempts remaining shown |
| OTP attempts exhausted | `RATE_LIMITED` | Cool down with the wait stated |
| File type rejected | `MEDIA_TYPE_UNSUPPORTED` | Accepted formats listed, file kept |
| File too large | `MEDIA_TOO_LARGE` | Cap stated, with a suggestion to photograph rather than scan |
| Upload URL expired | `UNKNOWN` | Silent remint and retry. The user sees nothing |
| Already an owner | `CONFLICT` | Sent to the owner dashboard, not shown an error |

## Open questions

- What counts as acceptable ID. Aadhaar, PAN, passport, driving licence? Aadhaar carries specific handling obligations worth checking before accepting it.
- Is property ownership proof required, or only identity? Identity only for v1 means a listing can be posted by someone who does not own the building.
- Retention period for ID documents after a decision.
- Does a rejected owner keep their drafts? Currently yes.
