# Database

Empty until Milestone 2. That milestone delivers, in order:

1. Numbered forward-only migrations in `migrations/`, each paired with a down migration.
2. `ALTER TABLE ... ENABLE ROW LEVEL SECURITY` on every table before any policy is written.
3. pgTAP tests in `tests/`, one positive and one negative case per policy.
4. `seed.sql` with enough properties across a few cities to exercise geo search.

Nothing here may use `USING (true)`.
