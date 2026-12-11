# Design

## Context

- Requirements: [spec](specs/catalog/ingredients/spec.md). Why: [proposal](proposal.md).
- Catalog already follows a pattern for a uniquely named aggregate: `Meal`, `MealName` (tidy plus `key`),
  a uniqueness check before `save`, and a `UNIQUE(name_key)` index as a safety net
  ([ADR 0003](../../../docs/adr/0003-bounded-contexts-and-module-layout.md#meal-is-its-own-aggregate)).
  Ingredient copies it.
- Migrations: per context, plain SQL, the next number is `0002` ([ADR 0002](../../../docs/adr/0002-persistence-and-backup.md)).

## Goals / Non-Goals

**Goals:** an Ingredient aggregate and an `IngredientView` stable enough for the next change's picker and modal.

**Non-Goals:** delete (needs "used by a meal"), destinations, search on the Ingredientes screen.

## Domain model (Catalog)

- **Ingredient**: aggregate root and entity, immutable like `Meal`. Fields: `IngredientId` (UUID),
  `IngredientName`. `Ingredient.add(name)` and `ingredient.rename(name)` each return a new `Ingredient`.
- **IngredientName** (VO): the same tidy and key rules as `MealName`. Both use one catalog-domain helper,
  extracted from `MealName`.
- **IngredientNameUniqueness** (domain service): `ensureAvailable(ingredient)`, built on
  `IngredientRepository.isNameTakenByAnotherIngredient(ingredient)`, which never counts the ingredient
  itself. Used by `AddIngredient` and `RenameIngredient`.
- **IngredientRepository**: `save` (insert or update by id, no business errors), `findById`, `findAll`,
  `isNameTakenByAnotherIngredient`. Implemented in SQLite and in memory, with one shared contract suite.
- Errors: `IngredientNameRequiredError` (400), `IngredientNameAlreadyInListError` (409), `IngredientNotFoundError` (404).
- No domain events: nothing consumes `IngredientRenamed` yet.

## Decisions

1. **Ingredient is its own aggregate.** **ADR 0004** (an aggregate boundary, and it reverses the interview decision).
   - Considered: a value object inside Meal. That was the previous decision; it gives no closed list and no
     stable id for destinations.
   - Considered: one `IngredientList` aggregate holding every ingredient. It could guard uniqueness itself,
     but it is one large aggregate locked by every edit. ADR 0003 rejected the same shape for meals.
   - Meals will refer to ingredients **by id only**, never by holding Ingredient objects, so the two
     aggregates stay small and are saved separately.
2. **Catalog owns the ingredient list (id and name); Shopping keys its own ingredient data by `IngredientId`.**
   That data is needs, and later the To Do destination. `IngredientId` goes into the shared kernel now,
   next to `MealId`. **ADR 0004.**
   - Considered: Shopping owns Ingredient, since ingredients exist for shopping. Catalog would then
     ask Shopping for names and existence, while Shopping asks Catalog for meal ingredients and usage: a
     two-way dependency between contexts. It is clean only if ingredients are maintained from the shopping
     side, with no "used by a meal" rule.
   - Considered: keeping `IngredientId` in Catalog until Shopping needs it. That gains nothing, since the
     sharing is already decided.
3. **Two small uniqueness services, not one generic one.** Meal and Ingredient each get their own.
   - Considered: a shared `NameUniqueness<T>`. It would save a few lines but tie two aggregates together.
     Revisit if a third uniquely named aggregate appears.
4. **API**: `GET /api/ingredients`, `POST /api/ingredients` (201 with the view), `PUT /api/ingredients/:id` with
   `{ name }`, in its own `ingredientRoutes.ts` plugin with its own error mapping. Fastify scopes
   `setErrorHandler` to the plugin that sets it
   ([encapsulation](https://fastify.dev/docs/latest/Reference/Encapsulation/)).
5. **Web**: `/ingredientes` in `src/apps/web/catalog/`, linked from the Platos header. It has an inline
   add form and an inline rename on each row. The add form is a component of its own (`AddIngredientForm`)
   so the meal form's modal can reuse it in the next change.

## Risks / Trade-offs

- [Until `catalog-meal-details` lands, ingredients exist that no meal uses] → Harmless. Delete arrives with that
  change.
- [Renaming an ingredient changes every meal at once, which may surprise] → That is what we want; the rename UI
  shows only the ingredient.

## Migration Plan

- Migration `0002-ingredients.sql` creates `ingredients (id, name, name_key UNIQUE)` `STRICT`. It is additive, so
  rolling back to the previous image still works.

## ADRs to write

- `0004-ingredient-is-its-own-aggregate.md`: decisions 1 and 2 (aggregate boundary and ownership).
