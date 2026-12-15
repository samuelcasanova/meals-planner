# Tasks

Each group ends with something usable on the Menú semanal screen. Tests that prove a scenario carry its exact name.

## 1. Rule warnings on the slots

- [x] 1.1 `RuleWarning` and `PlannableMeal.findWarnings` / `fits`, used by `MenuGenerator` instead of `allows` and its own gap check; verify new `PlannableMeal.test.ts` (each rule, several at once, inactive gives none) and `MenuGenerator.test.ts` unchanged and passing
- [x] 1.2 `warnings` on every slot of `WeekMenuView`, with `ServedHistory` passed to the use cases that return it; verify `GetOpenWeekMenus.test.ts` (warning goes away with the placement, deactivated meal gives none, gap with a fake history)
- [x] 1.3 `warnings` in the week menu contract; verify `weekMenus.routes.test.ts` (meal edited through `/api/meals` so it breaks a rule)
- [x] 1.4 Warning texts on the slot row and in the panel; verify `MenuSemanal.test.tsx`
- [x] 1.5 Glossary: **Rule warning** belongs to the meal in a slot, not to the edit; verify it matches spec "Rule warnings"

## 2. Replace with a suggestion

- [x] 2.1 `WeekMenu.replace`; verify `WeekMenu.test.ts` (pin kept, unfilled slot, meal already in the week rejected)
- [x] 2.2 `MealSuggester`; verify `MealSuggester.test.ts` (the four scenarios of "Suggestions for a slot", random ties, slot without a meal)
- [x] 2.3 `ReplaceMeal` with `MealInactiveError` and `MealNotFoundError`; verify `ReplaceMeal.test.ts` (rule-breaking meal accepted with its warnings, inactive rejected)
- [x] 2.4 `SuggestMeals`, sharing the open week and menu checks with `ChangeOpenWeekMenu`; verify `SuggestMeals.test.ts`
- [x] 2.5 `GET …/suggestions` and `POST …/replace` with their errors; verify `weekMenus.routes.test.ts`
- [x] 2.6 Cambiar por otro / Elegir plato in the panel, with reasons, warnings and Usar; verify `MenuSemanal.test.tsx`
- [x] 2.7 Glossary: add **Replacement**; update **Replace** (any slot, label Elegir plato) and **Suggestion** (new order); verify they match the spec

## 3. Search replacements

- [x] 3.1 `MealCatalog.search` in `CatalogMealCatalog`; verify `CatalogMealCatalog.test.ts` (ignores accents, alphabetical)
- [x] 3.2 `SearchReplacements` and `GET …/replacements?search=`; verify `SearchReplacements.test.ts` and `weekMenus.routes.test.ts`
- [x] 3.3 Search box under the suggestions, debounced like Platos, with a message when nothing is found; verify `MenuSemanal.test.tsx`

## 4. Move a meal

- [x] 4.1 `WeekMenu.move`; verify `WeekMenu.test.ts` (pins swapped, empty destination, slot without a meal rejected)
- [x] 4.2 `MoveMeal` and `ListDestinations`; verify `MoveMeal.test.ts` and `ListDestinations.test.ts` (13 slots, warnings for both meals, nothing saved)
- [x] 4.3 `GET …/destinations` and `POST …/move`; verify `weekMenus.routes.test.ts` (swap saved in SQLite despite the unique index)
- [x] 4.4 Mover a… in the panel with the 13 slots and Aquí; verify `MenuSemanal.test.tsx`
- [x] 4.5 Glossary: **Move** swaps whole slots, empty and unfilled ones included; verify it matches spec "Move a meal"
- [x] 4.6 Remove **Undo** from the glossary and from roadmap row 6; verify neither file mentions it

## 5. Decisions and release

- [ ] 5.1 Write `docs/adr/0009-rule-warnings-are-worked-out-on-read.md`; verify it lists options and why one won for design decision 1
- [ ] 5.2 Tag `v0.6.0`, deploy, run the smoke test; verify a replace and a move on the deployed app

## Workflow follow-up

- Run `code-review-and-quality` and `code-simplification` on the diff before calling the change done.
- Archive with `/openspec-archive-change` once ADR 0009 exists and the glossary matches the specs; mark roadmap row 6 archived.
