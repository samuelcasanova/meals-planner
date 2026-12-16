# Tasks

Tests that prove a scenario carry its exact name.

## 1. Fixed meals in the catalog

- [x] 1.1 Glossary: add **Fixed meal** and update **Placement**; roadmap: add this change as row 12; verify the glossary matches the spec
- [x] 1.2 `fixed` in `Placement`, with `FixedMealNeedsOneSlotError` and `hasSameFixedSlotAs`; verify `Placement.test.ts` (the scenarios of "Fixed meal has one slot", "Default placement")
- [x] 1.3 Store `fixed` with migration `0005-fixed-meals.sql`; verify `MealRepository.test.ts` (first save and saving again) and `migrations.test.ts` (existing meals not fixed and still with their ingredients)
- [x] 1.4 `FixedSlotAvailability` in `AddMeal` and `EditMeal`; verify `EditMeal.test.ts` and `AddMeal.test.ts` (the scenarios of "One fixed meal per slot", saving a fixed meal again)
- [x] 1.5 `placement.fixed` and the two errors in the meals API; verify `meals.routes.test.ts`

## 2. Generation puts them in their slot

- [ ] 2.1 `fixed` in `PlannableMeal`, filled by `CatalogMealCatalog`; verify `CatalogMealCatalog.test.ts`
- [ ] 2.2 `MenuGenerator` chooses the fixed candidate first; verify `MenuGenerator.test.ts` (served last week, out of season, inactive)
- [ ] 2.3 Generating again and filling; verify `GenerateWeekMenu.test.ts` (the two pinned scenarios of "Fixed meal goes in its slot") and `FillSlot.test.ts` ("Slot of a fixed meal filled")
- [ ] 2.4 From the catalog to the menu over HTTP; verify `weekMenus.routes.test.ts` (meal fixed through `/api/meals`, in its slot after generating, with no rule warnings)

## 3. Meal form and Platos list

- [ ] 3.1 "Todas las semanas" in `PlacementFields`, with one day and one mealtime; verify `MealForm.test.tsx` (several values cleared, a single one kept, gap hidden, unticking, sentence with and without a season)
- [ ] 3.2 Message naming the meal that has the slot, and messages for a missing day or mealtime; verify `MealForm.test.tsx` (shown on choosing, not for the meal being edited, shown after a 409)
- [ ] 3.3 Slot of each fixed meal in Platos; verify `Platos.test.tsx` (fixed, and fixed but inactive)

## 4. Close and release

- [ ] 4.1 Bump the version, tag `v0.9.0`, deploy, run the smoke test; verify on the deployed app that Pizza and Embutidos, once fixed, are in their slots after generating
- [ ] 4.2 Write `docs/adr/0013-fixed-meals-are-part-of-placement.md`; verify it lists the options and why one won

## Workflow follow-up

- Run `code-review-and-quality` and `code-simplification` on the diff before calling the change done.
- Archive with `/openspec-archive-change` once ADR 0013 exists and the glossary matches the specs; mark roadmap row 12 archived.
