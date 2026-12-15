# Design

## Context

- Requirements: [menu-editing](specs/planning/menu-editing/spec.md).
- The generation rules live in two places today: placement in `PlannableMeal.allows`, the repeat gap inside
  `MenuGenerator`. Both answer yes or no; warnings need to know which rule.
- `ChangeOpenWeekMenu` already wraps every slot change (open week, menu exists, save, view).

## Goals / Non-Goals

**Goals:** each generation rule is written once, for generation, suggestions and warnings. Row 7 replaces
`NoServedHistory` and every warning and ranking works with real data, with no change here.

**Non-Goals:** undo, optimistic locking.

## Domain model (Planning)

- **RuleWarning** (VO, values listed once): `mealtime`, `weekday`, `season`, `repeat-gap`.
- **PlannableMeal**: `findWarnings(slot, lastServed)` returns the rules broken. `fits(slot, lastServed)` = active and no
  warnings; it replaces `allows` and the gap check in `MenuGenerator`.
- **WeekMenu**, still the only aggregate, gains:
  - `replace(ref, mealId)`: keeps the pin. A repeated meal fails in the constructor (`MealTwiceInWeekError`).
  - `move(from, to)`: swaps the two whole slot states; `SlotHasNoMealError` when `from` has no meal.
- **MealSuggester** (domain service): `suggest(entries, slot, category, served, random)` → up to 5.
- **MealCatalog** port gains `search(text)`, adapted over Catalog's `ListMeals({ search })`. Like the Platos search, it
  also matches ingredient names.
- New errors: `MealInactiveError`, `MealNotFoundError` (an id the catalog doesn't have).
- No domain events: `ConfirmedMenuChanged` only exists once a menu can be confirmed (row 7).

## Decisions

1. **Warnings are worked out on every read, never stored. ADR 0009.**
   - Considered: storing them with the slot when it is edited. Rejected: they go stale when a placement changes, and need
     a migration.
   - Cost: every use case that returns a week menu now needs `ServedHistory`.
2. **Destination warnings come from trying each move.** `menu.move(from, to)` is computed for the 13 slots without saving,
   and the warnings of both slots are read from the result, so the preview can't differ from the real move.
3. **Suggestions and search are two endpoints.** Suggestions are ranked with random ties; search is alphabetical, so
   results don't jump while typing.
   - Considered: sending all replacements and filtering in the page. Rejected: it would copy Catalog's accent-insensitive
     search into the UI.
4. **API**, all under `/api/week-menus/:week/slots/:date/:mealtime/`:
   - `GET suggestions` and `GET replacements?search=` → `[{ meal, sameCategory, weeksSinceServed | null, warnings }]`.
   - `GET destinations` → 13 of `{ slot, movedWarnings, swappedWarnings }`.
   - `POST replace { mealId }`, `POST move { to: { date, mealtime } }` → the week menu.
   - Every slot in a week menu gains `warnings`.
   - New errors: 404 `meal-not-found`; 409 `meal-already-in-week`, `meal-inactive`.
5. **Web**, following the mockup's two modes inside `SlotPanel`:
   - "Cambiar por otro" (or "Elegir plato" on a slot without a meal) lists the suggestions with "Usar", and a search box
     under them. "Mover a…" lists the 13 slots with "Aquí".
   - Reason line: "Mismo color · hace 5 semanas", "Azul · aún no servido". A warning replaces the reason.
   - Warning texts: "No suele ir en cenas", "No suele ir los jueves", "Fuera de temporada", "Aún no toca repetirlo". On
     the slot they sit under the meal name with an icon, as text, not by colour alone.
   - The panel closes after Usar or Aquí, as after its other actions. No confirmation line: it only carried Deshacer.
   - Suggestions use `staleTime: Infinity` and `gcTime: 0` (TanStack Query 5): the list stays still while open, and
     reopening the panel gives a new one.

## Risks / Trade-offs

- [Many warnings on the menu if placements are too strict] → They never block, and the fix is in Platos.
- [A slot changed by hand but not pinned is lost on Generar otro menú] → The existing dialog already says only pinned
  slots are kept.

## Migration Plan

- No schema change. Release `v0.6.0` through the tag workflow; rollback is the previous image.

## ADRs to write

- `0009-rule-warnings-are-worked-out-on-read.md`: decision 1.
