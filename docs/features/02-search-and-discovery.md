# 02. Search and discovery

> **Product Pivot Note (2026-12-17):** Confirmed by the product owner, the home page (`/`) serves the dedicated **Shree Swami Samarth Krupa PG Services** portal rather than a third-party marketplace. Visitors land directly on the flagship Balewadi High Street Boys Wing with live room-by-room bed availability, included PG services, rules, reviews, and an interactive wing switcher across operator-owned SSSK-PG wings (`PgPortalView` / `usePgPortalViewModel`).

The page that decides whether the product works. Everything else is downstream of someone finding a room they like.

## Actors and trigger

Anyone, signed in or not. Entry from the home page search box, a city landing page, a shared link with filters in the query string, or the browser back button.

## Preconditions

None. Search is public. This is deliberate: a listing nobody can see before signing up is a listing nobody books.

## Flow

```mermaid
flowchart TD
  A[User types or adjusts a filter] --> B{Debounce 300ms}
  B --> C[Cancel any in flight request]
  C --> D[Write filters to the URL]
  D --> E[GET /api/v1/properties/search]
  E --> F{Results?}
  F -->|yes| G[Render cards and map pins]
  F -->|no| H[Empty state with the narrowest filter called out]
  G --> I{Scrolled near the end?}
  I -->|yes, has_more| J[Fetch next cursor page]
  G --> K[Hover or intersect a card]
  K --> L[Prefetch the detail route]
```

### Steps

1. User changes a filter. We debounce 300ms so typing "kotharud" is one request and not nine.
2. Any in flight request is aborted. A slow earlier response must never overwrite a newer one.
3. Filters go into the URL. The result is that search is shareable, bookmarkable and survives a refresh. It also makes the back button behave.
4. We call the search edge function with typed query parameters.
5. Results render as cards in a list, with pins on the map beside them.
6. Scrolling near the bottom fetches the next page using the cursor from `meta.next_cursor`.
7. Hovering a card, or the card entering the viewport on mobile, prefetches the detail route.

## Filters

| Filter | Type | Notes |
|--------|------|-------|
| `query` | text | Matched against a `tsvector` over title and description |
| `city` | text | The one filter almost everyone sets |
| `locality` | text | Optional narrowing inside a city |
| `min_rent`, `max_rent` | number | Applied to the cheapest room in the property |
| `gender` | enum | `male`, `female`, `coed` |
| `room_type` | enum array | `single`, `double`, `triple`, `shared` |
| `amenities` | code array | ANDed. Asking for wifi and laundry means both |
| `lat`, `lng`, `radius_km` | number | Draws the search circle |
| `sort` | enum | `relevance`, `rent_asc`, `rent_desc`, `distance`, `rating_desc` |

Every one is validated by a Zod schema shared with the edge function. The client and the server agree on what a valid filter is because they import the same file.

## Pagination

Keyset, not offset. Offset pagination duplicates and skips rows whenever a listing is inserted while someone is scrolling, and on a marketplace that happens constantly.

Each sort mode has its own cursor encoding `(sort_key, id)`. The `id` breaks ties, without which two properties at the same rent can trap the cursor. A distance sorted cursor also encodes the origin, so page two cannot silently re-sort around a moved map. Changing the sort invalidates the cursor and resets to page one. See ADR 0004.

Admin tables use offset. They are small, they are internal and page numbers are genuinely useful there.

## Screen states

| State | What it shows |
|-------|---------------|
| Loading, first page | Six card skeletons sized like real cards, map greyed with the previous pins still visible |
| Loading, next page | Two skeletons at the bottom. The list above does not move |
| Empty | "No PGs match these filters", the single most restrictive filter named, and one button to clear it. Never a dead end |
| Error | The reason, a retry button and the last good results kept on screen if we had any |
| Success | Cards, pins, and a count |

The empty state is worth real effort. Naming the guilty filter, usually rent or radius, turns a dead end into one click.

## Map and list on mobile

A toggle, working down to 360px. List is the default. The map is a mode, not a squeezed panel. Selecting a pin scrolls the matching card into view, selecting a card highlights its pin.

The map component (`PropertyMapCanvas`) is dynamically imported with `next/dynamic` (`ssr: false`). For v1, it renders a self-contained interactive coordinate canvas (see ADR 0008) so offline and fake-driver environments work without external tile keys before wiring MapLibre vector tiles.

## Performance

Target is under 300ms server side at 50k properties.

| Concern | Approach |
|---------|----------|
| Geo radius | GIST index on `properties.location` |
| City list query | Composite index on `(city, status)` |
| Rent range | BTREE on `rooms.monthly_rent` |
| Keyword | GIN over a generated `tsvector` |
| Amenity AND filter | Generated `smallint[]` column with GIN, queried with `@>`. See ADR 0003 |
| Rating and cover image | Aggregated in the SQL projection or a scheduled materialised view. Never a query per card |

That last row is the N+1 trap. Twenty cards each fetching their own rating is twenty round trips and a slow page that looks fine in development with three rows of seed data.

The list projection is lean on purpose: cover image only, no description, no full room list. Card content and nothing more.

## Data and endpoints

`GET /api/v1/properties/search` as an edge function.

It is an edge function rather than PostgREST because it combines PostGIS distance, a text search rank, an array containment filter and an aggregate, then encodes a cursor. That is multi-step logic, which is the rule from document 00.

Public reads carry `Cache-Control` and an `ETag`, returning `304` when nothing changed. Search results are public and identical for everyone, so a shared cache is safe here. Anything user specific must not be cached this way.

TanStack Query `staleTime` is long for listings. Rooms do not appear and vanish by the second.

## Security

`properties` policy: anyone reads rows where `status = 'active'`. Draft, pending and suspended listings are invisible to the public, and to other owners.

The projection contains no owner contact details of any kind.

## Failure modes

| What happened | Code | What the user sees |
|---------------|------|--------------------|
| Filters fail validation, usually a hand edited URL | `VALIDATION_FAILED` | Bad filters dropped, the rest run, a quiet note saying so |
| Stale or corrupt cursor | `INVALID_CURSOR` | Silently reset to page one. Do not show an error for this |
| Search times out | `TIMEOUT` | Retry button. Retryable by the taxonomy, so one automatic retry happens first |
| Too many requests | `RATE_LIMITED` | Back off, with the wait shown |

## Open questions

- Does `relevance` mean text rank only, or a blend with rating and recency? Blending needs a tiebreaker that is stable enough for a cursor.
- Do we save recent searches for signed in seekers?
- Radius default when someone searches a city without granting location. Currently the whole city, no circle.
