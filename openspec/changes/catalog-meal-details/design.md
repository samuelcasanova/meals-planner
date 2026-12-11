# Design

## Context

- Requirements: [meals delta](specs/catalog/meals/spec.md), [ingredients delta](specs/catalog/ingredients/spec.md).
  Scope: [proposal](proposal.md).
- Builds on `catalog-ingredients`: the `Ingredient` aggregate, `IngredientId` in the shared kernel,
  `IngredientRepository`, `GET/POST /api/ingredients`, `AddIngredientForm`, migration `0002`.
- Current `Meal`: immutable (id, name, category, active). `AddMeal` checks name uniqueness before `save`.
  [ADR 0003](../../../docs/adr/0003-bounded-contexts-and-module-layout.md#meal-is-its-own-aggregate) says the check
  becomes a domain service once rename needs it.
- `meals` is `STRICT` with no CHECK on allowed values ([ADR 0002](../../../docs/adr/0002-persistence-and-backup.md)).
- Mockup screens Platos and Editar plato, unpacked from `docs/inputs/meals.html`: the web layout follows them,
  minus prep time, announcement and delete.

## Goals / Non-Goals

**Goals:** `MealView`, which Catalog publishes to other contexts, reaches its final shape except the
announcement setting. Each task group ends with a feature that works end to end.

**Non-Goals:** optimistic locking (one planner, last write wins); pagination.

## Domain model (Catalog)

- **Meal** (aggregate root, stays immutable):
  - `Meal.add(details)`, `meal.edit(details)`, `meal.deactivate()` and `meal.reactivate()` each return a new
    `Meal` with the same id.
  - `details` = name, category, `ingredientIds`, placement. `edit` never changes `active`.
  - Ingredients are an ordered list of `IngredientId`. A duplicate id raises `DuplicateIngredientError`: this
    rule belongs to the meal.
- **Ingredient existence** spans aggregates. `AddMeal` and `EditMeal` check every id with
  `IngredientRepository.findById`, raising `IngredientNotFoundError`. A foreign key is the safety net.
- **Placement** (VO): `mealtimes`, `weekdays`, `season` (months 1–12, sorted, no repeats), `repeatGap` (1–8).
  - `Placement.default()` is the only place the defaults live.
  - Errors: `MealtimeRequiredError`, `WeekdayRequiredError`, `InvalidPlacementError` (for a gap or value out of range).
  - One VO rather than four: nothing uses a season or a gap on its own yet.
- **Mealtime** values move into the shared kernel, as the context map lists. **Weekday** stays in Catalog:
  Planning needs only the strings of the meal view.
- **MealNameUniqueness** (domain service): `ensureAvailable(meal)`, built on
  `MealRepository.isNameTakenByAnotherMeal(meal)`, which replaces `existsWithNameKey`. Used by `AddMeal`
  and `EditMeal`.
- **Deleting an unused ingredient**: `DeleteIngredient` asks `MealRepository.isIngredientListed(id)`, raises
  `IngredientInUseError` (409), then `IngredientRepository.remove(id)`. Both aggregates are in Catalog, so a use
  case may read both.
- `MealRepository.findById` is added; `MealNotFoundError` maps to 404.
- **MealView**: `ingredients` is `{ id, name }[]`. The application layer fills in names from `IngredientRepository`,
  so a renamed ingredient shows its new name everywhere, and search matches current names.
- No domain events: nothing consumes them yet.

## Decisions

1. **Placement as JSON text columns** (`mealtimes`, `weekdays`, `season`) plus `repeat_gap INTEGER` on `meals`.
   **ADR 0005.**
   - They are fixed values with no identity, read and written only with their meal.
   - Considered: bitmasks. Compact, but unreadable in the database.
   - JSON support is built into the SQLite bundled with `node:sqlite` (3.51, checked locally;
     [JSON functions](https://www.sqlite.org/json1.html)).
2. **Placement backfill by table rebuild (`0003`), not `ADD COLUMN … DEFAULT`.** Part of **ADR 0005.**
   - A `NOT NULL` column needs a DEFAULT, which would copy `Placement.default()` into the schema for good,
     against ADR 0002.
   - The rebuild follows SQLite's [documented procedure](https://www.sqlite.org/lang_altertable.html#otheralter):
     `meals_new`, then `INSERT … SELECT` with the defaults as a one-off backfill, then drop and rename.
   - It runs before `0004`, so no foreign key points at `meals` yet.
3. **Meal ingredients in a `meal_ingredients (meal_id, ingredient_id, position)` table (`0004`)**, with a
   primary key `(meal_id, ingredient_id)`.
   - Foreign keys: to `meals` with `ON DELETE CASCADE`, to `ingredients` with `ON DELETE RESTRICT`.
   - `save` upserts the meal row and replaces its links in one transaction (`platform/sqlite/transaction.ts`).
   - Considered: a JSON array of ids. Then nothing in the database stops a deleted ingredient being referenced.
   - `node:sqlite` enables foreign keys by default (`enableForeignKeyConstraints`,
     [docs](https://nodejs.org/api/sqlite.html#new-databasesyncpath-options)). A repository test proves it.
4. **Search and category filter run in the application layer over `findAll()`**:
   `GET /api/meals?search=&category=`.
   - Matching ignores accents, which needs the domain's key normalization. SQLite `LIKE` only folds ASCII case.
   - The catalog is ~100 meals.
   - On the server, because the UI holds no domain rules.
5. **Edit is one replace, `PUT /api/meals/:id`, with the full details**, because Editar plato has one
   "Guardar". `POST /api/meals` takes the same body.
   - Considered: one command per field, which adds endpoints no caller needs in a CRUD-shaped context.
6. **Deactivate and reactivate are their own commands**: `POST /api/meals/:id/deactivate|reactivate`. The
   "Activo" switch calls them right away, not on "Guardar", as a mockup switch suggests.
7. **Contracts import the value lists** (`categoryValues`, `mealtimeValues`, `weekdayValues`) for `z.enum`.
   Months and gap are integers in the contract, range-checked in the domain.
8. **Ingredient picker: a combobox** following the [WAI-ARIA APG combobox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/).
   - It lists ingredients not yet in the meal, filtered client-side as you type, from one `GET /api/ingredients`.
     Filtering only narrows choices and rejects nothing, so no domain rule moves to the UI.
   - When no name matches exactly, its last option is "Crear «X»". That opens a
     [`<dialog>`](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/dialog) with
     `AddIngredientForm` prefilled; on success the new ingredient is added to the meal and the dialog closes.
   - Considered: `<datalist>`, which can't restrict input to the list.
9. **Web, following the mockup.**
   - Editar plato at `/platos/nuevo` and `/platos/:id`. Its controls:
     - toggle buttons (`aria-pressed`) for Tipo, mealtimes, the 7 days and the 12 months;
     - a "No repetir hasta pasadas" select from 1 to 8 semanas;
     - the "Activo" switch in the header.
   - Platos:
     - search box "Buscar plato o ingrediente" and chips Todos/Verde/Azul/Rojo;
     - each row's subtitle shows its mealtimes ("Comida", "Cena", "Comida o cena");
     - an inactive row is dimmed and its subtitle says "Inactivo", so the state is not shown by shade alone;
     - footer "N de M platos activos".
   - Delete an ingredient: a button on each Ingredientes row.

## Risks / Trade-offs

- [An ingredient created from the modal stays in the list if the meal is cancelled] → It can be deleted, since
  no meal lists it.
- [A future rebuild of `meals` must disable foreign keys, and SQLite cannot do that inside a transaction] →
  Record this in ADR 0005; the migration runner gains a per-file opt-out only when needed.
- [Full scan per search request] → Fine below thousands of meals; the web debounces typing.

## Migration Plan

- `0003` and `0004` run at start-up. Release `v0.3.0` through the tag workflow.
- Rollback: the `v0.2.0` image cannot insert into the rebuilt `meals` (new `NOT NULL` columns). Restore the
  nightly backup.

## ADRs to write

- `0005-value-object-collections-in-sqlite.md`: decisions 1–2 and the foreign-key caveat.
