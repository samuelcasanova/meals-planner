# Proposal

## Why

Ingredients become a closed list with identity, reversing the value-object decision in
[interview-outcome.md#ingredients](../../../docs/inputs/interview-outcome.md#ingredients):

- Picking from a list stops spelling variants that would turn into duplicates on the shopping list.
- A To Do destination keyed by id survives a rename; one keyed by name did not.

`catalog-meal-details` links meals to these ingredients, so this change goes first.

## What Changes

- **Ingredient** is an entity and its own aggregate in Catalog. Its name is tidied, required, and unique,
  compared ignoring case, accents and spaces (same rule as meal names).
- Add and rename an ingredient. Renaming an ingredient renames it in every meal, because meals will refer
  to it by id.
- **Ingredientes** screen, reached from Platos: an alphabetical list, "Añadir ingrediente" and rename.
  The add operation is the one the meal form's modal will call.

## Capabilities

### New Capabilities

- `catalog/ingredients`: the closed list of ingredients that meals refer to: adding, renaming, listing.

### Modified Capabilities

None.

## Bounded contexts and terms

- **Catalog** only. It now has two aggregates, Meal and Ingredient. `IngredientId` joins the shared
  kernel, because Shopping will key its ingredient data by it.
- The glossary's **Ingredient** row changes from a value object to an entity with a unique name.
- The context map keys Shopping's future **destination** by ingredient id instead of by normalized name.

## Out of scope

- Linking ingredients to meals, the picker and the create-ingredient modal (→ `catalog-meal-details`).
- Delete an unused ingredient (→ `catalog-meal-details`, where "used by a meal" first exists).
- Destinations (→ `shopping-todo-sync`).

## Impact

- API: `GET`/`POST /api/ingredients`, `PUT /api/ingredients/:id`.
- SQLite migration for the `ingredients` table. Web: Ingredientes route.
- Docs: glossary, context map, interview-outcome (decision reversed), roadmap (new row), ADR 0004.

## Open questions

None blocking.
