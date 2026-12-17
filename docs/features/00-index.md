# Feature specifications

One document per feature area. Each says who does what, in what order, what the screen shows while it waits, and what breaks.

Read this file first. It holds the rules every other document assumes.

| # | Document | Milestone |
|---|---|---|
| 01 | [Auth and onboarding](01-auth-and-onboarding.md) | 3 |
| 02 | [Search and discovery](02-search-and-discovery.md) | 4 |
| 03 | [Property detail](03-property-detail.md) | 4 |
| 04 | [Shortlist and enquiry](04-shortlist-and-enquiry.md) | 8 |
| 05 | [Booking](05-booking.md) | 6 |
| 06 | [Payments](06-payments.md) | 7 |
| 07 | [Owner onboarding and KYC](07-owner-onboarding.md) | 3 and 5 |
| 08 | [Owner property management](08-owner-management.md) | 5 |
| 09 | [Reviews](09-reviews.md) | 8 |
| 10 | [Admin](10-admin.md) | 9 |

---

## Roles

Three roles. One row per user in `profiles`.

| Role | How you get it | What it unlocks |
|------|----------------|-----------------|
| `seeker` | Assigned on first sign in by a Postgres trigger | Search, shortlist, enquire, book, pay, review |
| `owner` | Deliberate upgrade through KYC. Never automatic | Everything a seeker can do, plus listing and managing property |
| `admin` | Set by hand in the database. No self service path | Verification queue, suspension, review moderation, metrics |

An owner is still a seeker. The role is additive in practice even though the column holds one value.

---

## The shape of every document

1. **Actors and trigger.** Who starts it and from where.
2. **Preconditions.** What must already be true.
3. **Flow.** A diagram, then the numbered steps.
4. **Screen states.** Loading, empty, error, success. All four, every time.
5. **Data and endpoints.** Tables touched, endpoint called, PostgREST or edge function.
6. **Security.** Which policy carries the weight.
7. **Failure modes.** Error code, what the user sees, what they can do next.
8. **Open questions.** Anything not yet decided.

---

## Rules that apply everywhere

### Three states, never a bare spinner

Every async surface shows a loading skeleton shaped like the real content, an empty state that offers a next action, or an error state with a retry button. A spinner on its own is a defect.

### Errors are codes, not strings

The server returns `{ error: { code, message } }`. The client maps the code to copy through the translation function. A Postgres message never reaches a user. Codes live in `src/core/errors/codes.ts` and are a public contract.

### Nothing formats in the model

A repository returns `monthlyRent: 8500`. The ViewModel turns that into `₹8,500` and into `"3 beds left"`. Views receive finished strings plus boolean flags. This is what keeps role logic out of components.

### The owner phone number is never in a list response

Not in the search projection, not in the detail projection, not reachable through PostgREST. It comes from one endpoint, only after an enquiry is accepted. See document 04.

### PostgREST or edge function

Plain CRUD behind RLS goes through PostgREST. Anything needing a secret, a transaction, a third party call, or more than one step goes through an edge function. Each document says which and why.

### Money words

| Word | Meaning |
|------|---------|
| Token | Small amount to hold a bed while the owner decides |
| Deposit | Refundable security, paid once |
| Rent | Recurring monthly charge |

All three are rows in `payments`, separated by `kind`.

---

## Feature map

```mermaid
flowchart LR
  A[Sign in] --> B[Search]
  B --> C[Property detail]
  C --> D[Shortlist]
  C --> E[Enquiry]
  C --> F[Booking request]
  E --> G[Phone reveal]
  F --> H[Owner decision]
  H -->|approved| I[Token payment]
  I --> J[Stay active]
  J --> K[Stay ended]
  K --> L[Review]

  A --> M[Become an owner]
  M --> N[KYC]
  N --> O[List property]
  O --> P[Admin verification]
  P --> B
  H --> Q[Owner ledger]
```
