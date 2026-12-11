# Tasks

Requires `catalog-ingredients` archived. Each group ends with a feature working end to end.

## 1. Edit a meal (name, category)

- [x] 1.1 `MealNameUniqueness` and `MealRepository.isNameTakenByAnotherMeal` (replaces `existsWithNameKey`); `AddMeal` uses it; verify `MealNameUniqueness.test.ts` and repository contract tests (own name not counted) for both repositories
- [x] 1.2 `Meal.edit` keeping id and active flag; verify `Meal.test.ts`
- [x] 1.3 `MealRepository.findById`, `GetMeal`, `EditMeal`, `MealNotFoundError`; verify `EditMeal.test.ts` (rename to another meal's name rejected) and contract tests (save again after edit)
- [x] 1.4 `GET` and `PUT /api/meals/:id` (400/404/409); verify `meals.routes.test.ts` via `inject`
- [x] 1.5 `MealForm` (Nombre, Tipo buttons, Guardar, Cancelar) at `/platos/nuevo` and `/platos/:id`, rows link to it, `AddMealForm` removed; verify `MealForm.test.tsx` and `Platos.test.tsx`
- [x] 1.6 `docs/roadmap.md`: meal-details row says deactivate/reactivate, `planning-confirm` row gains delete of a never-served meal; verify both rows

## 2. Placement

- [ ] 2.1 `Mealtime` values in the shared kernel, `Weekday`, `Placement` VO with `Placement.default()`; verify `Placement.test.ts` (default, no mealtime, no weekday, gap 0 and 9, month 13, season sorted)
- [ ] 2.2 `Meal` holds placement; migration `0003` rebuilds `meals` with the default backfill; verify `migrations.test.ts` (existing meal gets the default, `name_key` stays unique) and contract tests round-trip placement
- [ ] 2.3 `AddMeal`/`EditMeal`, `MealView` and contracts carry placement; verify application tests and `meals.routes.test.ts` (no mealtime → 400 `mealtime-required`)
- [ ] 2.4 "Dónde puede ir" in `MealForm` (toggle buttons, gap select 1–8) and mealtimes as the Platos row subtitle; verify `MealForm.test.tsx` and `Platos.test.tsx`
- [ ] 2.5 Glossary **Repeat gap** becomes 1–8; verify it matches spec "Placement of a meal"

## 3. Ingredients of a meal

- [ ] 3.1 `Meal` holds an ordered `IngredientId` list, rejecting duplicates; verify `Meal.test.ts`
- [ ] 3.2 Migration `0004` `meal_ingredients` with foreign keys; `save` replaces links in a transaction; `isIngredientListed`; verify contract tests (round-trip order, save again, a missing ingredient id is refused by SQLite)
- [ ] 3.3 `AddMeal`/`EditMeal` check ingredients exist; `MealView.ingredients` as `{id, name}`; verify application tests (unknown ingredient, renamed ingredient shows new name) and `meals.routes.test.ts`
- [ ] 3.4 Ingredient picker (combobox) in `MealForm`; verify `MealForm.test.tsx` (keyboard selection, already listed ingredients not offered)
- [ ] 3.5 "Crear «X»" dialog reusing `AddIngredientForm`, adding the new ingredient to the meal; verify `MealForm.test.tsx` (created and added, duplicate name error shown in the dialog)
- [ ] 3.6 `DeleteIngredient` with `IngredientInUseError`, `DELETE /api/ingredients/:id` (404/409), delete button on Ingredientes rows; verify `DeleteIngredient.test.ts` (listed by an inactive meal), `ingredients.routes.test.ts`, `Ingredientes.test.tsx`

## 4. Search and colour filter

- [ ] 4.1 `ListMeals` with optional search text (name or current ingredient names) and category; verify `ListMeals.test.ts`
- [ ] 4.2 `GET /api/meals?search=&category=`; verify `meals.routes.test.ts`
- [ ] 4.3 Search box (debounced), Todos/Verde/Azul/Rojo chips and "N de M platos activos" footer on Platos; verify `Platos.test.tsx`

## 5. Deactivate and reactivate

- [ ] 5.1 `Meal.deactivate` / `Meal.reactivate`, `DeactivateMeal` / `ReactivateMeal`; verify `Meal.test.ts` and use case tests (details unchanged)
- [ ] 5.2 `POST /api/meals/:id/deactivate|reactivate`; verify `meals.routes.test.ts`
- [ ] 5.3 "Activo" switch on Editar plato; inactive Platos rows dimmed with "Inactivo" subtitle; verify `MealForm.test.tsx` and `Platos.test.tsx`
- [ ] 5.4 Glossary: add **Reactivate** (Activar); verify it matches spec "Deactivate and reactivate a meal"

## 6. Decisions and release

- [ ] 6.1 Check `docs/domain/context-map.md` against the code (meal view fields, `Mealtime` in the shared kernel); verify nothing contradicts it
- [ ] 6.2 Write `docs/adr/0005-value-object-collections-in-sqlite.md`; verify it lists options, why one won, and the foreign-key caveat
- [ ] 6.3 Tag `v0.3.0`, deploy, run the smoke test against the deployed URL; verify an existing meal shows the default placement after the migration

## Workflow follow-up

- Run `code-review-and-quality` and `code-simplification` on the diff before calling the change done.
- Archive with `/openspec-archive-change` once ADR 0005 exists and the glossary and context map match the specs.
