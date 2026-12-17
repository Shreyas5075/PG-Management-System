# 03. Property detail

The page that turns interest into an enquiry or a booking. Also the page Google indexes, so it is server rendered.

## Actors and trigger

Anyone. Reached from a search card, a shared link, or a search engine result.

## Preconditions

The property is `active`. Anything else returns 404 to the public, including a suspended listing. A suspended listing that still renders is a listing an owner can keep sharing by link.

## Flow

```mermaid
flowchart TD
  A[Request /pg/:slug] --> B[Server renders shell, gallery, rent, rules, amenities]
  B --> C[JSON-LD and OG tags in the HTML]
  C --> D[Client hydrates]
  D --> E[Map loads, lazily]
  D --> F[Reviews load, below the fold]
  D --> G[Owner card renders without a phone number]
  G --> H{Signed in?}
  H -->|no| I[Buttons prompt sign in]
  H -->|yes| J[Shortlist, Enquire, Request booking all live]
```

### Steps

1. The route is server rendered. The gallery, rent breakdown, rules, amenities and room list are in the initial HTML.
2. Structured data goes in the same response. `Product` and `LocalBusiness` JSON-LD, Open Graph tags, and a generated OG image.
3. The client hydrates. The map and the reviews load after, because neither is needed to understand the page.
4. The owner card shows a name and a response time. No phone number. See document 04.
5. Action buttons check sign in state. Signed out users see the buttons and get a sign in prompt on click, rather than the buttons being hidden. Hiding them hides the reason to sign up.

## Page sections

| Section | Rendered | Notes |
|---------|----------|-------|
| Photo gallery | Server | Cover first, then `sort_order`. Signed URLs, short TTL |
| Rent and deposit | Server | Per room type, because a single and a triple are different products |
| Room list | Server | Type, rent, deposit, beds free, AC, attached bathroom, floor |
| Amenities | Server | Icons plus labels, from the lookup table |
| Rules | Server | Gate time, visitors, smoking, alcohol, food policy, notice period |
| Location map | Client, lazy | Approximate pin until a booking is approved. See below |
| Reviews | Client, lazy | Paginated, newest first |
| Owner card | Server | Name, verified badge, response time. No contact details |

## Images

Private bucket. Every image is served through a signed URL with a short TTL, minted server side. A public bucket URL is permanent and unrevocable once it leaks.

Uploads are resized into WebP and AVIF, served with `srcset`, lazy loaded below the fold, with a blurhash placeholder so the layout does not jump.

## Location precision

The pin is approximate until a booking is approved. Exact address goes to the seeker once there is a real relationship.

This is a judgement call, not a spec requirement. The argument for it is that a precise pin plus photos is enough to identify a building, and owners are sharing their home. The argument against is that seekers filter hard on walking distance. Open question below.

## Screen states

| Surface | Loading | Empty | Error |
|---------|---------|-------|-------|
| Page shell | Server rendered, so no loading state | n/a | 404 for missing or inactive, 500 boundary otherwise |
| Gallery | Blurhash placeholders | Illustration plus "Photos coming soon" | Placeholder, no broken image icon |
| Map | Grey box at final height | n/a | "Map unavailable", address text still shown |
| Reviews | Three review skeletons | "No reviews yet. Be the first after your stay" | Retry, inline |

Fixing the map and gallery heights before they load is what stops the page jumping under someone's thumb.

## Data and endpoints

Detail is PostgREST with an embedded select, not an edge function. It is a single read guarded by RLS, so no secret and no transaction is involved. The rule from document 00 sends it to PostgREST.

One query, embedding rooms, images, amenities and the aggregated rating. Not five queries.

Signed URL minting happens server side during render.

## Security

| Table | Policy |
|-------|--------|
| `properties` | Public reads `status = 'active'` only |
| `rooms`, `property_images`, `property_amenities` | Readable when the parent property is active |
| `reviews` | Public read |
| `profiles` | The owner card reads a narrow projection. Phone is never in it |

## Failure modes

| What happened | Code | What the user sees |
|---------------|------|--------------------|
| Property missing or not active | `NOT_FOUND` | HTTP 404 with branded not-found view (`src/app/not-found.tsx`) and a search link |
| Signed URL expired mid session | `UNKNOWN` | Silent refetch of a fresh URL. The user sees nothing |
| Reviews fail | `TIMEOUT` or `UNKNOWN` | The section shows an error. The rest of the page is unaffected |

A failure in one lazy section must never take down the page. Each gets its own error boundary.

## SEO

- Server rendered HTML with real content, not a shell.
- `Product` and `LocalBusiness` JSON-LD.
- Dynamic OG image per property.
- `sitemap.xml` covering every active property.
- Canonical URL, because filters and tracking parameters will otherwise split the ranking.

## Open questions

- Approximate pin or exact pin before approval. Needs an owner opinion more than an engineering one.
- Do we show a "recently booked" signal? Useful, and easy to make feel manipulative.
- Slug format. `/pg/:city/:slug` reads better and helps SEO, at the cost of breaking links when a property moves city, which is rare but not impossible.
