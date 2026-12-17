# 0003 — Amenities stored relationally, filtered as an array

**Decision.** `property_amenities` stays the normalised source of truth, and `properties` carries a generated `smallint[]` column with a GIN index that the search query filters on with `@>`.

**Trade-off.** One denormalised column to keep in sync via trigger, in exchange for avoiding the `GROUP BY ... HAVING count(*) = k` pattern that is the first thing to miss the 300 ms budget once amenity filters are combined.
