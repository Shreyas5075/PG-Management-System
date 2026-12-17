# 09. Reviews

Small feature, one genuinely tricky policy. Reviews only come from people who actually stayed.

## Actors and trigger

A seeker whose stay has ended. Prompted from the booking card and from a notification.

## Preconditions

A booking exists for this seeker on this property with `status = 'ended'`. Nothing else qualifies. Not approved, not active, not cancelled.

## Flow

```mermaid
flowchart TD
  A[Owner marks vacated] --> B[Booking becomes ended]
  B --> C[Review prompt appears for the seeker]
  C --> D[Rating 1 to 5, optional comment]
  D --> E[Insert review]
  E --> F{Policy check}
  F -->|eligible| G[Published, property rating recalculated]
  F -->|not eligible| H[REVIEW_STAY_NOT_COMPLETED]
  G --> I[Admin can moderate]
```

## The eligibility policy, and the trap in it

The rule is enforced in the RLS policy, not in the UI. A UI check is a suggestion that a direct PostgREST call ignores.

The obvious implementation is a `WITH CHECK` subquery walking `bookings` to `rooms` to `properties`. **That implementation is wrong**, and it fails quietly.

Postgres applies RLS to tables referenced inside a policy expression. `rooms` is readable only when the parent property is active. So a seeker who genuinely completed a stay cannot review a property that has since been suspended: the subquery returns zero rows and the insert is denied, with no error explaining why.

The fix is a `SECURITY DEFINER` function that performs the eligibility check with RLS bypassed, and returns a boolean. The policy calls the function. The function does one thing and does it deterministically.

```
CREATE FUNCTION can_review(p_property_id uuid, p_user_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM bookings b
    JOIN rooms r ON r.id = b.room_id
    WHERE r.property_id = p_property_id
      AND b.seeker_id = p_user_id
      AND b.status = 'ended'
  );
$$;
```

`SET search_path` is not optional. A `SECURITY DEFINER` function without a pinned search path is a privilege escalation waiting to happen.

This applies to any policy that joins across tables with their own RLS. It is a general trap, not a reviews specific one.

## One review per stay

Unique constraint on `(property_id, seeker_id)`.

A seeker who stays twice at the same PG gets one review, not two. Editing within a window is the likely answer, rather than allowing a second row.

## Rating aggregation

Never computed per card at read time. Twenty cards each running an aggregate is the N+1 problem from document 02.

Either a generated column on `properties` maintained by trigger, or a materialised view refreshed on a schedule. The trigger is simpler and stays current. The materialised view is cheaper on write heavy tables, which this is not.

## Screen states

| Surface | Loading | Empty | Error |
|---------|---------|-------|-------|
| Review list | Three review skeletons | "No reviews yet. Be the first after your stay" | Retry inline |
| Review form | Button spinner, form locked | n/a | Banner, form unlocks, text kept |
| Rating summary | Skeleton bar | "Not rated yet". Not a zero, which reads as a bad score | Hidden on failure |

Showing `0.0` for an unrated property is actively harmful. It looks like a terrible PG rather than a new one.

## Data and endpoints

PostgREST insert with the policy doing the work. No edge function, because there is no secret, no transaction and no third party.

Reads are public and included in the property detail query.

Tables: `reviews`, plus `bookings` and `rooms` read inside the eligibility function.

## Security

| Concern | Handling |
|---------|----------|
| Who may insert | Only with `seeker_id = auth.uid()` and `can_review()` true |
| Who may read | Everyone. Reviews are public |
| Who may edit | The author, within a window. Open question below |
| Who may hide | Admins, through moderation. See document 10 |
| Rating range | `CHECK (rating BETWEEN 1 AND 5)` at the column |

Negative pgTAP cases worth writing:

1. A seeker with no booking on the property is denied.
2. A seeker with an `active` booking, not yet ended, is denied.
3. A seeker with an ended booking on a **suspended** property is allowed. This is the regression test for the trap above.
4. A second review from the same seeker is denied by the unique constraint.

## Failure modes

| What happened | Code | What the user sees |
|---------------|------|--------------------|
| No completed stay | `REVIEW_STAY_NOT_COMPLETED` | "You can review after your stay ends" |
| Already reviewed | `REVIEW_ALREADY_SUBMITTED` | Taken to their existing review |
| Rating out of range | `VALIDATION_FAILED` | Should be impossible through the UI. Alert if it fires |

## Open questions

- Can an owner respond to a review? Common, useful, and adds a table.
- Edit window length. Seven days is a reasonable default.
- Is a review anonymous, first name only, or full name? Affects honesty in both directions.
- Does a deleted account keep its reviews? Anonymising rather than deleting keeps the rating honest.
