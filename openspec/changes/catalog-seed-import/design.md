# Design

## Context

- Catalog already has the rules the import needs: `MealName`, `Category`, `IngredientName`, `Meal.add`,
  `Ingredient.add` and `Placement.default()`. Name uniqueness is checked by use cases against the repositories
  ([ADR 0003](../../../docs/adr/0003-bounded-contexts-and-module-layout.md#meal-is-its-own-aggregate)).
- `transaction()` in `platform/sqlite` is synchronous and every repository `save` opens its own, so two saves
  can't currently share one commit.
- The image ships only `src/` and the packages; the database is `/data/meals.db` inside the running container,
  in WAL mode, with no busy timeout.

## Goals / Non-Goals

**Goals:** reuse the domain's rules unchanged, make the import all or nothing, and make it runnable in the
deployed container with one command.

**Non-Goals:** a general import/export feature, re-runs or merges (see proposal), and any API or screen.

## Decisions

1. **`ImportCatalog` use case in `catalog/application`, building aggregates itself.** It checks that both
   repositories are empty and that no entry is still marked for review. Then it builds every `Ingredient`
   (one per name key) and every `Meal` in memory, checks for repeated meal name keys within the import, and
   only then saves.
   - Rejected: calling `AddIngredient`/`AddMeal` per entry. They save as they go, so a bad entry late in the file
     would be found after earlier ones were written. All or nothing would then depend on the database alone,
     and the in-memory tests couldn't show it.
   - Uniqueness only needs checking within the file, because the catalog is empty.
   - New errors: `CatalogNotEmptyError` and `ImportEntryToReviewError` (domain). The second names every entry
     still marked.
2. **Atomic writes via an async transaction at the composition root.** Add `inTransaction(database, async work)`
   to `platform/sqlite`, and make `transaction()` join an open transaction instead of failing on a nested `BEGIN`.
   The CLI wraps `importCatalog.run()` in it, so a technical failure part-way leaves nothing behind.
   - Rejected: a unit-of-work port in the domain. It would be a second persistence pattern for one command.
   - Rejected: savepoints. More moving parts, and nothing needs a partial rollback.
3. **JSON seed file, `JSON.parse` plus a zod shape check in the CLI.** A `"review": "<note>"` field marks a
   guess; any `review` left in the file blocks the import.
   - Rejected: YAML. Nicer to review by hand, but it adds a runtime dependency to the production image for a
     one-off (owner's call).
   - Rejected: a TypeScript data module. Typechecked, but it's code where the interview agreed a data file.
4. **One-off CLI at `src/apps/cli/importCatalog.ts`, run with `docker exec`.** It takes the seed file's path,
   opens `DATABASE_PATH`, runs the catalog migrations, imports, and prints the counts. The owner copies the
   seed file into the container (`docker cp`); the image does not ship it.
   - Rejected: importing on start-up when the catalog is empty. It would silently run again on an emptied
     database.
   - Rejected: an HTTP endpoint. A permanent write path for a one-off.
   - Rejected: shipping `seed/` in the image. Data the image never needs again (owner's call).
   - New app folder: amend ADR 0003's layout (see ADRs below).
5. **No domain model change.** Initial import is an application operation over the existing Meal and Ingredient
   aggregates. It publishes no event, and the context map is unchanged.

## Risks / Trade-offs

- [The server gets `SQLITE_BUSY` on a write during the import: WAL, and no busy timeout] → The import takes about
  a second; run it when nobody is editing. No timeout is added for a one-off.
- [JSON is harder to review by hand than YAML] → One meal per line where it fits; the import's error names
  each bad entry.
- [Transcribed names are wrong, or the less-healthy rule picks a colour the owner disagrees with] → The owner
  reviews the whole file before the import; each guess carries a `review` mark.
- [`transaction()` joining an outer transaction hides an accidental nesting] → Covered by a test. Only
  `inTransaction` opens the outer one.

## Migration Plan

1. Release the version with the import command.
2. Empty the deployed catalog. It holds only test data, so no backup: stop the container, delete
   `/data/meals.db` and its `-wal`/`-shm` files, start it again, and the migrations recreate the tables.
3. `docker cp seed/meals.json <container>:/tmp/meals.json`, then
   `docker exec <container> node src/apps/cli/importCatalog.ts /tmp/meals.json`.
4. Rollback: empty the catalog again and re-run with a fixed file.

## ADRs

- Amend [ADR 0003](../../../docs/adr/0003-bounded-contexts-and-module-layout.md): add `src/apps/cli/` (one-off
  commands, composition roots like `apps/server`). No new ADR: decisions 1–3 don't outlive this change.
