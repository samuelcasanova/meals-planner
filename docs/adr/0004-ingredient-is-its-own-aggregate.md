# 0004: Ingredient is its own aggregate, owned by Catalog

- Status: Accepted
- Date: 2026-12-11

## Context

[The interview](../inputs/interview-outcome.md#ingredients) first settled on ingredients as value objects, plain names inside a meal. That gives no closed list to pick from, so spelling variants would end up as duplicates on the shopping list. A Microsoft To Do destination keyed by name would also be lost on every rename.

This reverses that decision.

## Decision

### Ingredient is an entity and an aggregate of its own

- Considered: a value object inside `Meal`, the previous decision.
- Considered: one `IngredientList` aggregate holding every ingredient, which could guard unique names itself.
- Why: an `IngredientId` survives renames. A single list would be one large aggregate locked by every edit, the shape [ADR 0003](0003-bounded-contexts-and-module-layout.md#meal-is-its-own-aggregate) rejected for meals.
- Meals refer to ingredients by id only.

### Catalog owns the list; `IngredientId` is in the shared kernel

- Considered: Shopping owning `Ingredient`, since ingredients exist for shopping.
- Why: Catalog would then ask Shopping for names and existence while Shopping asks Catalog for meal ingredients, a two-way dependency between contexts.
- Shopping keys its own data about an ingredient (needs, and later the To Do destination) by `IngredientId`.

## Consequences

- Unique names are checked by the `IngredientNameUniqueness` domain service before saving, with a unique index as a safety net, as for meals.
- Renaming an ingredient changes it in every meal.
