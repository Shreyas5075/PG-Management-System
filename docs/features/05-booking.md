# 05. Booking

The hardest feature in the product, because two people can want the same bed at the same moment.

## Actors and trigger

A signed in seeker requests a room from the detail page. The owner approves or rejects from their dashboard.

## Preconditions

- Seeker is signed in with a complete profile.
- Property is `active`.
- The chosen room shows at least one free bed.

## Booking lifecycle

```mermaid
stateDiagram-v2
  [*] --> pending: seeker requests
  pending --> approved: owner approves, beds decrement
  pending --> rejected: owner rejects
  pending --> cancelled: seeker withdraws
  approved --> active: move in date arrives, token paid
  approved --> cancelled: either side cancels, beds restored
  active --> ended: stay completes, beds restored
  rejected --> [*]
  cancelled --> [*]
  ended --> [*]: review now allowed
```

Only the owner moves `pending` to `approved` or `rejected`. Only the seeker moves `pending` to `cancelled`. Anything else is `BOOKING_INVALID_TRANSITION`.

## Flow

```mermaid
sequenceDiagram
  participant S as Seeker
  participant App
  participant EF as Edge function
  participant DB as Postgres
  participant O as Owner

  S->>App: Pick room, move in date, duration
  App->>EF: POST /api/v1/bookings with Idempotency-Key
  EF->>DB: Validate, insert booking as pending
  DB-->>S: Request sent
  DB-->>O: Appears in owner bookings
  O->>EF: PATCH /api/v1/bookings/:id/status approved
  EF->>DB: BEGIN
  EF->>DB: SELECT room FOR UPDATE
  alt available_beds > 0
    EF->>DB: decrement, set approved, audit
    EF->>DB: COMMIT
    DB-->>S: Approved, pay the token
  else no beds
    EF->>DB: ROLLBACK
    DB-->>O: BOOKING_NO_BEDS_AVAILABLE
  end
```

### The three step form

1. **Room and dates.** Room type, move in date, duration in months. Rent and deposit update live as they choose.
2. **Review.** Rent, deposit, token, total on move in. No surprises at the payment step.
3. **Confirm.** One button, disabled while submitting, with an idempotency key attached.

Progress is kept if they drop off. Someone comparing four PGs will leave this form half filled more than once.

## Pending does not hold a bed

This is the design decision that shapes everything else.

A pending request reserves nothing. Five seekers can hold pending requests against one bed, and that is correct: the owner picks. If pending held beds, one seeker sitting on an unanswered request would take a room off the market for days.

The consequence is that the race lives in the approval path, not the request path. Two owners, or one owner with two browser tabs, approving two requests for the last bed at the same instant is the case that must produce exactly one approval.

## Atomic bed handling

Inside one Postgres function, inside one transaction:

```
BEGIN
  SELECT available_beds FROM rooms WHERE id = ... FOR UPDATE;
  IF available_beds < 1 THEN RAISE EXCEPTION USING ERRCODE = 'P0100';
  UPDATE rooms SET available_beds = available_beds - 1 WHERE id = ...;
  UPDATE bookings SET status = 'approved' WHERE id = ...;
  INSERT INTO audit_log ...;
COMMIT
```

`FOR UPDATE` is what makes the second transaction wait rather than read a stale count. Never read the count in the client, decide, then write. Between the read and the write anything can happen.

The `CHECK (available_beds >= 0 AND available_beds <= total_beds)` constraint is the backstop. If the constraint ever fires there is a bug in the function, and the database refusing the write is exactly what should happen.

**Every change to `available_beds` goes through this one function.** Approval decrements. Cancellation from `approved`, and `ended`, restore. No other code path touches the column. A counter with several writers drifts, and a drifted bed count is invisible until someone arrives at a full PG.

## Screen states

| Surface | Loading | Empty | Error |
|---------|---------|-------|-------|
| Booking form | Skeleton on room options | "No rooms available", link back to search | Field errors inline, server errors as a banner |
| Submit | Button disabled with spinner, form locked | n/a | Banner with the code mapped to copy, form unlocks, values kept |
| Booking status | Skeleton card | "No bookings yet" plus a search link | Retry inline |
| Owner queue | Three row skeletons | "No pending requests" | Retry |

Booking status uses `staleTime: 0`. A seeker refreshing to see if they were approved must not be served a cached "pending".

## Idempotency

`POST /api/v1/bookings` accepts an `Idempotency-Key` header. Same key, same result, one row.

Without it, a double tap on a slow connection creates two pending requests, the owner sees duplicates and may approve both. The key is stored with the response so a replay returns the original answer rather than recomputing it.

## Data and endpoints

| Endpoint | Type | Why |
|----------|------|-----|
| `POST /api/v1/bookings` | Edge function | Validation, availability check, idempotency |
| `PATCH /api/v1/bookings/:id/status` | Edge function | Transaction with a row lock |
| Booking list and detail | PostgREST | Plain reads behind RLS |

Tables: `bookings`, `rooms`, `audit_log`.

A partial index on `bookings (room_id) WHERE status = 'pending'` keeps the owner queue fast, since that is the only slice anyone queries repeatedly.

## Security

- Seeker inserts only with `seeker_id = auth.uid()`.
- Readable by the seeker who made it and by the owner of the room's property. Nobody else.
- Only the owner transitions to `approved` or `rejected`, enforced in the policy, not in the UI.
- Soft delete through `status`. Bookings are never physically deleted, because the payment and audit trail must survive.

## Failure modes

| What happened | Code | What the user sees |
|---------------|------|--------------------|
| Last bed taken during approval | `BOOKING_NO_BEDS_AVAILABLE` | Owner sees "already taken", request auto rejects, seeker is told |
| Move in date in the past | `BOOKING_MOVE_IN_DATE_IN_PAST` | Field error on the date input |
| Illegal status change | `BOOKING_INVALID_TRANSITION` | Generic error plus a Sentry alert. The UI should not have offered it |
| Double submit | `BOOKING_DUPLICATE_REQUEST` | Taken to the existing booking |
| Owner not verified | `OWNER_NOT_VERIFIED` | Should not happen. Unverified owners have no active listings |

Not retryable, any of them. Retrying a full room does not empty it, which is why `isRetryable` returns false for these codes.

## Test cases that matter

1. Two concurrent approvals for the last bed. Exactly one succeeds. This is an acceptance criterion.
2. Replaying the create request with the same idempotency key. One row.
3. Cancelling an approved booking restores the bed.
4. A seeker attempting to approve their own booking. Denied by policy, with a negative pgTAP case.

## Open questions

- Does approval expire? An approved booking with no token payment after 48 hours holds a bed indefinitely. Auto cancel and restore is the likely answer.
- Can a seeker hold several pending requests at the same PG for different room types? Currently yes.
- Who can cancel an `active` stay, and what happens to the deposit? This needs a policy decision before Milestone 6, not during it.
