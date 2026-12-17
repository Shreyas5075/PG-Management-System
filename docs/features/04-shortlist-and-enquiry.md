# 04. Shortlist and enquiry

Two small features that share one important rule: this is where the owner phone number lives, and where it is protected.

## Part A. Favourites

### Actors and trigger

A signed in seeker taps the heart on a card or on the detail page.

### Flow

```mermaid
flowchart LR
  A[Tap heart] --> B{Signed in?}
  B -->|no| C[Sign in prompt, remember the intent]
  C --> D[After sign in, apply the favourite]
  B -->|yes| E[Flip the heart immediately]
  E --> F[Write to favourites]
  F -->|ok| G[Done, no toast]
  F -->|fails| H[Flip back, short message]
```

The write is optimistic. The heart flips before the server answers, because a heart that waits 400ms feels broken. On failure it flips back with a brief message. Nothing else on the page moves.

### Data

`favourites`, composite primary key `(seeker_id, property_id)`. The composite key gives idempotency for free: a double tap cannot create two rows.

PostgREST, guarded by RLS. No edge function. A favourite is one insert or delete with no secret involved.

### Security

A seeker reads, inserts and deletes only rows where `seeker_id = auth.uid()`. Nobody else can see anyone's shortlist, owners included. An owner knowing who is watching their listing is a pressure tactic we do not want to enable.

### Screen states

The favourites page needs a real empty state: an illustration, one line, and a button to search. A blank page after someone taps the tab reads as a bug.

---

## Part B. Enquiries

### Actors and trigger

A signed in seeker sends a message from the detail page. The owner replies by accepting or declining.

### Flow

```mermaid
sequenceDiagram
  participant S as Seeker
  participant App
  participant DB as Postgres
  participant O as Owner

  S->>App: Write message, send
  App->>DB: Insert enquiry, status pending
  DB-->>O: Appears in the owner inbox
  O->>App: Accept or decline
  App->>DB: Update status
  alt accepted
    S->>App: Tap Show contact
    App->>DB: Edge function checks the accepted enquiry
    DB-->>S: Phone number, one call, logged
  else declined
    S-->>S: Sees declined. No contact details, ever
  end
```

### Steps

1. Seeker writes a message. We prefill something sensible like "Is a single room available from 1 October?" and let them edit it. A blank box gets fewer enquiries than a prefilled one.
2. Insert into `enquiries` with `status = 'pending'`.
3. The owner sees it in their inbox and accepts or declines.
4. On acceptance the seeker gets a "Show contact" button.
5. Tapping it calls a dedicated endpoint which checks for an accepted enquiry between these two users before returning the number.

### The phone number rule

This deserves its own section because it is an acceptance criterion in the spec.

The owner phone number is not in the search projection, not in the detail projection, not in the owner card, and not selectable through PostgREST by anyone but the owner themselves.

It comes from one endpoint. That endpoint:

1. Confirms the caller is signed in.
2. Confirms an `enquiries` row exists between this seeker and this property with `status = 'accepted'`.
3. Returns the number.
4. Writes to `audit_log`.

A signed out user cannot reach it by any route, including a direct PostgREST call. That is the criterion, and the test for it is a negative pgTAP case plus an E2E attempt.

### Why an edge function

It is multi-step: check a relationship on one table, then read a protected column on another, then log. RLS alone could express the check, but the audit entry and the narrow projection make a function the cleaner home.

### Data

| Table | Use |
|-------|-----|
| `enquiries` | `property_id`, `from_user`, `message`, `status` |
| `profiles` | Phone, read by the function only |
| `audit_log` | One row per reveal |

Statuses: `pending`, `accepted`, `declined`, `expired`.

### Security

- Seeker inserts only with `from_user = auth.uid()`.
- Seeker reads their own enquiries. The property owner reads enquiries on their properties.
- Only the owner can move the status.
- Phone reveal never touches the client's own permissions. The function checks and decides.

### Failure modes

| What happened | Code | What the user sees |
|---------------|------|--------------------|
| Contact requested with no accepted enquiry | `FORBIDDEN` | "Send an enquiry first". Not a raw denial |
| Duplicate enquiry to the same property | `BOOKING_DUPLICATE_REQUEST` | Taken to the existing thread instead of creating a second |
| Favourite write fails | `UNKNOWN` | Heart flips back, short message, nothing else moves |
| Enquiry rate limit hit | `RATE_LIMITED` | "Too many enquiries, try again shortly". This is the anti spam path |

### Rate limiting

Per user and per IP, at the edge. Without it, one script can enquire on every property in a city and harvest phone numbers the moment any owner accepts. The limit is the difference between a marketplace and a lead scraping target.

## Open questions

- Do enquiries auto expire? A pending enquiry sitting for three weeks helps nobody. Seven days is the current thinking.
- Does the seeker phone go to the owner on acceptance, symmetrically? Probably yes, and it needs stating in the consent copy.
- Notification channel. In app only for v1, or email too? Realtime chat is explicitly out of scope, so something has to tell the owner an enquiry arrived.
