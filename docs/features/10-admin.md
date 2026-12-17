# 10. Admin

The smallest surface with the largest permissions. Everything here is logged.

## Actors and trigger

An admin, from `/admin`. Role set by hand in the database. There is no self service route to admin and there never will be.

## Flow

```mermaid
flowchart TD
  A[Admin dashboard] --> B[Owner verification queue]
  A --> C[Property review queue]
  A --> D[Review moderation]
  A --> E[Platform metrics]

  B --> F{Decide}
  F -->|approve| G[is_verified true, owner can publish]
  F -->|reject| H[Reason recorded, owner can resubmit]

  C --> I{Decide}
  I -->|approve| J[Property becomes active and public]
  I -->|reject| K[Back to draft with a reason]
  I -->|suspend| L[Removed from public view, owner sees why]

  M[All of the above] --> N[audit_log]
```

## Part A. Owner verification queue

Oldest first. Each row shows the submitted ID document through a short TTL signed URL, the phone verification state, and the account age.

Approve sets `is_verified`. Reject records a reason the owner can read and act on. "Rejected" with no reason produces a support ticket and a resubmission of the same document.

Every document view is logged, not just every decision. Who looked at someone's ID and when is exactly the kind of thing that needs answering later.

## Part B. Property review queue

Checking the listing, not the person. Photos match the description, rent is plausible, address resolves, rules are not discriminatory beyond the gender policy field.

Three outcomes: approve to `active`, reject to `draft` with a reason, or suspend if it was already live.

## Part C. Review moderation

Reviews are public by default and moderated after the fact, not before. Pre moderation means a queue that grows faster than anyone clears it, and reviews that arrive three days late are worth little.

Reported reviews surface here. A hidden review keeps its row and stops counting towards the rating. Rows are never deleted, because an argument about a removed review needs the removed review.

## Part D. Metrics

Signups by role, active listings by city, bookings by status, payment volume, conversion from search to enquiry to booking, and median time from request to owner decision.

That last one is the health metric. Everything else measures the past. Owner response time predicts whether the marketplace works next month.

## Screen states

| Surface | Loading | Empty | Error |
|---------|---------|-------|-------|
| Queues | Row skeletons | "Nothing waiting". A good empty state here, not a sad one | Retry |
| Document viewer | Skeleton at final size | n/a | "Could not load document". Never decide on a document you could not see |
| Metrics | Skeleton per tile | Zero state per tile | Per tile error, dashboard survives |

## Pagination

Offset here, not keyset.

Admin tables are small, internal, and page numbers genuinely help when someone is working through a queue across a session. The keyset argument from document 02 is about public feeds where rows are inserted constantly underneath a scroll.

## Data and endpoints

Mostly PostgREST with admin policies. Edge functions only where a secret or multiple steps are involved: minting a signed URL for an ID document, and any decision that writes across several tables.

Tables: `profiles`, `properties`, `reviews`, `audit_log`, plus the KYC submissions table.

## Security

This is the part to get right.

| Rule | Why |
|------|-----|
| Role guarded in `proxy.ts` and again in every policy | The route guard is convenience. The policy is the boundary |
| Policies read `profiles.role`, never the JWT claim | A demoted admin keeps the claim for up to an hour. See ADR 0002 |
| Every privileged action writes to `audit_log` with actor, action, entity, entity id and diff | Both for accountability and for answering questions months later |
| ID document access logged per view | The most sensitive read in the product |
| No admin creation through the app | Escalation through the UI is the attack worth closing entirely |

The `audit_log` diff is worth the storage. "Admin X suspended property Y" answers less than it seems. "Admin X changed status from active to suspended with reason Z at time T" answers the actual question.

## Failure modes

| What happened | Code | What the user sees |
|---------------|------|--------------------|
| Non admin reaches an admin route | `ROLE_REQUIRED` | 404, not 403. A 403 confirms the route exists |
| Two admins act on one item at once | `CONFLICT` | Current state shown, decision reloaded |
| Document URL expired | `UNKNOWN` | Silent remint |
| Audit write fails | n/a | **The action rolls back.** An unlogged privileged action is worse than a failed one |

That last row is a real design decision. The audit write is part of the transaction, not a side effect after it.

## Open questions

- Do we need admin tiers? A moderator who can hide reviews but not see ID documents is a reasonable split, and it is a schema change once there are admins in production.
- Suspension appeals. Currently the owner sees the reason and can contact support, which is not a real process.
- Data retention for ID documents. Referenced in document 07 and still undecided.
- Does the platform ever act on a booking, for example forcing a refund in a dispute? No mechanism exists, and disputes will happen.
