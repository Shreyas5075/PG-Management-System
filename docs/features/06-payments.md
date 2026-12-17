# 06. Payments

Money, so the rules are stricter. The client never writes a payment row. Not once, not for a status update, not for convenience.

## Actors and trigger

A seeker pays a token after approval, a deposit on move in, and rent monthly. The gateway calls us back through a webhook.

## Preconditions

- Booking is `approved` for a token payment.
- Booking is `active` for rent.

## Flow

```mermaid
sequenceDiagram
  participant S as Seeker
  participant App
  participant EF as Edge function
  participant DB as Postgres
  participant GW as Gateway

  S->>App: Pay token
  App->>EF: POST /api/v1/payments/intent, Idempotency-Key
  EF->>GW: Create order
  GW-->>EF: Order id
  EF->>DB: Insert payment, status created, gateway_ref
  EF-->>App: Order id
  App->>GW: Open checkout
  S->>GW: Pay
  GW-->>App: Client side callback, optimistic only
  GW->>EF: POST /api/v1/payments/webhook
  EF->>EF: Verify signature
  EF->>DB: Upsert on gateway_ref, mark paid
  EF->>DB: Audit log
  EF-->>GW: 200
  App->>DB: Poll or refetch, show confirmed
```

### The point of that diagram

There are two paths back from the gateway and only one of them is trusted.

The client side callback is a hint. It tells us to start showing a pending state. It can be forged, it can be missed if the user closes the tab, and it can arrive before the gateway has settled anything.

The webhook is the truth. It is signed, it is server to server, and it is what flips a payment to `paid`.

A build that trusts the client callback will mark unpaid bookings as paid the first time someone closes the tab at the right moment.

## Payment kinds

| Kind | When | Amount |
|------|------|--------|
| `token` | After approval, to hold the bed | Small, fixed or a percentage |
| `deposit` | On move in | `rooms.security_deposit` |
| `rent` | Monthly | `rooms.monthly_rent` |

Statuses: `created`, `paid`, `failed`, `refunded`.

## Idempotency

Two separate mechanisms, for two separate problems.

**Creating an intent** takes an `Idempotency-Key` header. A double tap must not create two gateway orders.

**The webhook** is idempotent on `gateway_ref`, which carries a unique constraint. Gateways retry. They retry on timeout, they retry on a 500, and some retry on success if the 200 was slow. Replaying the same webhook twice must produce one `paid` row, and that is an acceptance criterion.

The unique constraint is what enforces it. Application logic that checks before inserting still races against itself.

## Raw event storage

Every webhook is stored raw, signed payload included, before any processing.

When a payment is disputed months later, "the row says paid" is a weak answer. The signed event the gateway actually sent is a strong one. It also makes a replay reproducible when something goes wrong in processing.

## The adapter

The gateway sits behind an interface. No component, no ViewModel and no repository imports a gateway SDK.

```
interface PaymentGateway {
  createOrder(amount, currency, reference): Promise<GatewayOrder>
  verifyWebhook(payload, signature): boolean
  refund(gatewayRef, amount): Promise<RefundResult>
}
```

One implementation for Razorpay, one for Stripe, chosen by environment variable. Same pattern as the driver approach from the earlier prototype.

Razorpay is the likely default given an Indian market and UPI support. The adapter means that is a configuration decision and not an architectural one.

## Screen states

| Surface | Loading | Empty | Error |
|---------|---------|-------|-------|
| Pay button | Disabled with spinner. Never clickable twice | n/a | Banner, button re enabled, no order created twice |
| Gateway checkout | Owned by the gateway | n/a | Gateway's own errors, mapped on return |
| Payment status | "Confirming your payment" with a real explanation of the wait | n/a | "Taking longer than usual" plus a support route. Never a silent hang |
| Payment history | Row skeletons | "No payments yet" | Retry |

The confirming state is the one people panic in. Money has left their account and the screen says nothing. Tell them what is happening and how long it usually takes.

`staleTime: 0` for payment status. Poll or subscribe.

## Data and endpoints

| Endpoint | Type | Why |
|----------|------|-----|
| `POST /api/v1/payments/intent` | Edge function | Gateway secret, plus a write |
| `POST /api/v1/payments/webhook` | Edge function | Signature verification, service role write |
| Payment history | PostgREST, read only | Plain read behind RLS |

Tables: `payments`, `payment_events` for raw webhooks, `bookings`, `audit_log`.

## Security

**`payments` is read only to the client.** Every write comes from an edge function using the service role key. There is no RLS policy permitting a client insert or update, because the correct number of client writes to a payments table is zero.

The service role key exists only in edge function environment variables. If the identifier appears anywhere under `src/`, ESLint fails the build. That rule is already in the scaffold.

Webhook signature verification happens before parsing. An unsigned or badly signed payload is rejected without being interpreted.

Reads are scoped to the seeker who owns the booking and the owner of the room's property.

## Failure modes

| What happened | Code | What the user sees |
|---------------|------|--------------------|
| Gateway down at intent | `PAYMENT_GATEWAY_UNAVAILABLE` | Retryable. One automatic retry, then a message |
| Bad webhook signature | `PAYMENT_SIGNATURE_INVALID` | Nothing. Logged and alerted. This is either a bug or an attack |
| Webhook replay | `PAYMENT_ALREADY_SETTLED` | Nothing. Return 200 so the gateway stops retrying |
| Card declined | Gateway code, mapped | Clear reason plus a retry with a different method |
| User abandons checkout | n/a | Payment stays `created`. A scheduled job expires it |

## Reconciliation

A payment stuck in `created` means the webhook never arrived. This will happen.

A scheduled job polls the gateway for orders older than fifteen minutes still sitting in `created`, and settles them from the gateway's own record. Without it, someone somewhere has paid and the product does not know.

## Test cases that matter

1. Replay the same webhook twice. One `paid` row. Acceptance criterion.
2. Webhook arrives before the client callback. Handled.
3. Webhook arrives for a booking cancelled in the meantime. Refund path.
4. Two intent calls with the same idempotency key. One gateway order.

## Open questions

- Refund policy on cancellation. Full, partial by notice period, or owner decides? This is a product and legal question, not an engineering one.
- Do we collect rent monthly through the platform, or only the token and deposit? Collecting rent makes us a payment processor with everything that implies.
- Who absorbs the gateway fee.
