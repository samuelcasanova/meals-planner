# 0005: Value-object collections in SQLite

- Status: Accepted
- Date: 2026-12-14

## Context

A meal now holds collections: placement (mealtimes, weekdays, months) and its ingredients. SQLite has no array type, and [ADR 0002](0002-persistence-and-backup.md) keeps allowed values out of the schema.

## Decision

### Placement is stored as JSON text columns on `meals`

- Columns: `mealtimes`, `weekdays`, `season` (JSON arrays) and `repeat_gap` (integer).
- Considered: bitmasks. Compact, but unreadable in the database.
- Considered: one table per collection. These values have no identity and are only read and written with their meal, so a join buys nothing.
- Why: readable, and the JSON support is built into the SQLite bundled with `node:sqlite` ([JSON functions](https://www.sqlite.org/json1.html)).
- Nothing queries inside them: search and filters run in the application layer, so no JSON index is needed.

### Adding the placement columns rebuilds `meals` (migration `0003`)

- Considered: `ADD COLUMN … NOT NULL DEFAULT …`. A `NOT NULL` column needs a default, and that would copy `Placement.default()` into the schema for good, against ADR 0002.
- Why: the rebuild follows SQLite's [documented procedure](https://www.sqlite.org/lang_altertable.html#otheralter), and the defaults appear only as a one-off backfill in the migration.

### Ingredients of a meal are rows in `meal_ingredients`, not JSON (migration `0004`)

- Primary key `(meal_id, ingredient_id)` plus `position` to keep the order.
- Foreign keys: to `meals` with `ON DELETE CASCADE`, to `ingredients` with `ON DELETE RESTRICT`.
- Considered: a JSON array of ids. Nothing in the database would then stop a deleted ingredient from being referenced.
- Why the split: a value without identity goes in JSON; a reference to another aggregate goes in a table the database can check.
- Exception: a reference to another context's aggregate goes in JSON, because the database must not check it ([ADR 0012](0012-week-needs-aggregate.md)).
- `save` replaces a meal's rows in one transaction. `node:sqlite` enforces foreign keys by default, and a repository test proves it.

## Consequences

- Rebuilding `meals` or `ingredients` again is harder now that `meal_ingredients` points at them. Both parts of this caveat come from SQLite:
  - The documented procedure needs `PRAGMA foreign_keys = OFF`, which does nothing inside a transaction, and the migration runner wraps every file in one. The runner would need a per-file opt-out. It is not built yet.
  - With foreign keys on, `DROP TABLE` runs an implicit `DELETE FROM` first ([DROP TABLE](https://www.sqlite.org/lang_droptable.html)). On `meals` that would cascade and silently empty `meal_ingredients`. `0003` was safe only because it ran before `0004` created the table.
- `v0.2.0` cannot insert into the rebuilt `meals` (new `NOT NULL` columns), so rolling back to it means restoring the nightly backup.
- A new collection of the same kind (for example, announcement settings) follows the same rule: JSON for plain values, a table for references.
