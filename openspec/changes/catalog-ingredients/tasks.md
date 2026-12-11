# Tasks

## 1. Record the decision

- [x] 1.1 Update `docs/domain/glossary.md` (Ingredient is an entity with a unique name), `docs/domain/context-map.md` (Catalog aggregates Meal and Ingredient; `IngredientId` in the shared kernel; Shopping keys needs and destinations by it), `docs/inputs/interview-outcome.md#ingredients` (2026-12-11 reversal) and `docs/roadmap.md` (new row before `catalog-meal-details`); verify none of them still calls an ingredient a value object

## 2. Add and list ingredients

- [x] 2.1 Extract the tidy/key helper from `MealName`; `IngredientName` VO; verify `IngredientName.test.ts` and `MealName.test.ts`
- [x] 2.2 `IngredientId` in the shared kernel; `Ingredient` aggregate (`add`, `rename`) and `IngredientRepository` interface; verify `Ingredient.test.ts` (rename keeps id)
- [x] 2.3 `InMemoryIngredientRepository`, `SqliteIngredientRepository`, migration `0002-ingredients.sql`; verify one contract suite for both: first save, save again, `findById`, reopen after close, own name not counted as taken
- [x] 2.4 `IngredientNameUniqueness`, `AddIngredient`, `ListIngredients`; verify their tests cover added, spaces tidied, empty name, other spelling taken, alphabetical order, empty list
- [x] 2.5 `GET` and `POST /api/ingredients` (400/409) in `ingredientRoutes.ts`; verify `ingredients.routes.test.ts` via `inject`
- [x] 2.6 Ingredientes screen at `/ingredientes`, linked from Platos, with list, empty state and `AddIngredientForm` (Spanish errors); verify `Ingredientes.test.tsx` and `AddIngredientForm.test.tsx`

## 3. Rename an ingredient

- [x] 3.1 `RenameIngredient` with `IngredientNotFoundError`; verify its tests cover renamed, rename to another's name, respelling own name, empty name, unknown ingredient
- [x] 3.2 `PUT /api/ingredients/:id` (400/404/409); verify `ingredients.routes.test.ts`
- [x] 3.3 Inline rename on each Ingredientes row; verify `Ingredientes.test.tsx` shows the new name and the duplicate error

## 4. Decisions and release

- [x] 4.1 Write `docs/adr/0004-ingredient-is-its-own-aggregate.md`; verify it covers aggregate boundary and ownership, lists the options and why one won, and links the reversed interview decision
- [ ] 4.2 Tag `v0.2.0`, deploy, run the smoke test against the deployed URL; verify `/ingredientes` loads and an added ingredient survives a container restart

## Workflow follow-up

- Run `code-review-and-quality` and `code-simplification` on the diff before calling the change done.
- Archive with `/openspec-archive-change`, then apply `catalog-meal-details`.
