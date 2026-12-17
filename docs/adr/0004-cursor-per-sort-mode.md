# 0004 — One keyset cursor shape per sort mode

**Decision.** Each `sort` value gets its own opaque base64 cursor encoding `(sort_key, id)`, and a distance-sorted cursor additionally encodes the search origin so page 2 cannot re-sort around a moved centre.

**Trade-off.** More cursor code than a single offset, and a cursor is invalid across a sort change (the client resets to page 1), but pagination stays stable while rows are inserted underneath it.
