# 08. Owner property management

Everything an owner does after verification. Listing rooms, handling requests, watching the money.

## Actors and trigger

A verified owner, from `/owner`. The whole section is guarded by role in `proxy.ts`.

## Property lifecycle

```mermaid
stateDiagram-v2
  [*] --> draft: owner creates
  draft --> pending_review: owner submits
  pending_review --> active: admin approves
  pending_review --> draft: admin rejects with a reason
  active --> suspended: admin suspends
  suspended --> active: admin reinstates
  active --> draft: owner unpublishes
```

Only `active` is publicly visible. `draft` and `pending_review` are visible to the owner. `suspended` is visible to the owner with the reason shown, because an owner who cannot see why they were suspended will just create a second listing.

## Part A. Property editor

### Flow

```mermaid
flowchart TD
  A[Create property] --> B[Basics: title, description, address, city, locality, pincode]
  B --> C[Pin the location on a map]
  C --> D[Gender policy and property type]
  D --> E[Rules: gate time, visitors, smoking, alcohol, food, notice]
  E --> F[Rooms: type, rent, deposit, beds, AC, bathroom, floor]
  F --> G[Photos, cover first]
  G --> H[Amenities from the lookup list]
  H --> I{Complete?}
  I -->|no| J[Show what is missing, save as draft]
  I -->|yes| K[Submit for review]
```

### Autosave, always

Every step saves as a draft. An owner filling this in on a phone, interrupted by a tenant, must not lose twenty minutes of typing.

### Completeness, not validation

The submit button is not simply disabled. It shows what is missing: "Add at least one photo and one room". A disabled button with no explanation is the most common reason an owner gives up here.

### Photos

| Rule | Reason |
|------|--------|
| Signed upload URL per file | Same flow as document 07 |
| Type and size checked twice | Client for speed, server for truth |
| Resized to WebP and AVIF on upload | Document 03 serves them responsively |
| Drag to reorder, `sort_order` persisted | Owners care about which photo leads |
| Exactly one `is_cover` | Enforced with a partial unique index, not application logic |

### Rooms

One property has many rooms. Rent lives on the room, not the property, because a single and a shared room are different products at different prices.

`available_beds` is editable here **only when nothing is booked**. Once bookings exist, the count is owned by the booking function from document 05. Letting an owner set it by hand while approvals are decrementing it is how a counter drifts.

Reducing `total_beds` below current occupancy is rejected with a clear message.

## Part B. Bookings queue

### Flow

```mermaid
flowchart LR
  A[Pending requests] --> B[Seeker, room, dates, duration]
  B --> C{Decide}
  C -->|approve| D[Atomic decrement, seeker notified]
  C -->|reject| E[Optional reason, seeker notified]
  D --> F[Awaiting token payment]
  F --> G[Active on move in]
  G --> H[Mark vacated]
  H --> I[Bed restored, review unlocked]
```

Sorted oldest first. A request sitting for three days is the one costing a booking.

Approval calls the same edge function as document 05. Nothing here touches bed counts directly.

"Mark vacated" ends a stay, restores the bed and unlocks the review. It is also the only way a seeker can ever review, so the prompt to do it needs to be visible.

## Part C. Occupancy and ledger

### Dashboard

One endpoint, `GET /api/v1/owner/dashboard`, returning everything in a single round trip: occupancy rate, beds free against total, pending requests, revenue this month, overdue rent.

One endpoint rather than six is a deliberate choice. Six parallel calls on a dashboard is the same N+1 problem in a different costume.

### Ledger

Every payment across every property. Filterable by property, kind and status. Exportable to CSV, because owners reconcile against their own books.

Read only. Owners do not edit payment rows, for the reasons in document 06.

## Screen states

| Surface | Loading | Empty | Error |
|---------|---------|-------|-------|
| Property list | Card skeletons | "No properties yet" plus a prominent create button | Retry |
| Editor | Skeleton per section | n/a | Field errors inline, autosave failure as a persistent banner |
| Photos | Progress bar per file | Dropzone with formats and cap | Per file error, others continue |
| Bookings queue | Row skeletons | "No pending requests. Nice." | Retry |
| Dashboard | Skeleton per tile | Zero state per tile, not a blank card | Per tile error. One failure does not blank the dashboard |
| Ledger | Table row skeletons | "No payments yet" | Retry |

The autosave failure banner has to persist. A toast that fades while someone keeps typing loses their work silently.

## Data and endpoints

| Thing | Type |
|-------|------|
| Property and room CRUD | PostgREST behind RLS |
| Image upload URL | Edge function, `POST /api/v1/media/sign-upload` |
| Booking approval | Edge function, `PATCH /api/v1/bookings/:id/status` |
| Dashboard | Edge function, aggregated |
| Ledger | PostgREST, read only |

Tables: `properties`, `rooms`, `property_images`, `property_amenities`, `bookings`, `payments`, `audit_log`.

## Security

- Owner reads and writes only their own properties. The child tables are writable only by the parent property's owner, which needs checking on `rooms`, `property_images` and `property_amenities` separately. Each gets a negative pgTAP case.
- The sign upload endpoint verifies ownership of the target property before minting a URL. Without that check, any owner could upload into any other owner's listing.
- Status transitions to `active` are admin only. An owner cannot publish themselves past review.
- Owners never see seeker contact details beyond what an accepted enquiry reveals.
- Every write is audited.

## Failure modes

| What happened | Code | What the user sees |
|---------------|------|--------------------|
| Publish attempt while unverified | `OWNER_NOT_VERIFIED` | Explanation plus a link to verification status |
| Total beds set below occupancy | `VALIDATION_FAILED` | Current occupancy stated in the message |
| Edit while a booking is in flight | `CONFLICT` | Reload prompt showing what changed |
| Upload to a property they do not own | `FORBIDDEN` | Generic error plus an alert. This should be impossible through the UI |
| Autosave fails | `UNKNOWN` | Persistent banner, local draft retained, retry offered |

## Open questions

- Can an owner delete a property with historical bookings? Soft delete through `status` says no, and the payment trail agrees.
- Multiple owners per property, for family run PGs. The schema has one `owner_id`. Adding a join table later is a migration, so it is worth deciding now.
- Does editing an `active` listing send it back to review? Price changes probably not, address changes probably yes.
