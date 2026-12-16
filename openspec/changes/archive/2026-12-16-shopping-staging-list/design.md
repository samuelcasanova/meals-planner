# Design

## Context

- Requirements: [shopping-list](specs/shopping/shopping-list/spec.md).
- `InProcessEventBus` already delivers both events with all 14 slots, and loses them if the process dies or a handler
  fails ([ADR 0010](../../../docs/adr/0010-events-in-process-without-an-outbox.md)).
- A context may import only another's `application` folder, and Planning's events and `Clock` are in its `domain`.

## Goals / Non-Goals

**Goals:** one operation handles a confirmation, a change and the catch-up, and repeating it changes nothing.

**Non-Goals:** state per ingredient, such as ticking or syncing one item (row 11 may need it).

## Domain model

**Shopping**

- **WeekNeeds**, aggregate root, one per week: `week` and its recorded meals `{ mealId, ingredientIds, cleared }`.
  - Invariant: a meal is recorded once per week, and its ingredients never change after that.
  - `reconcile({ slots, ingredientsOf, today })`: keeps recorded meals, drops pending ones that left the menu, records
    new ones dated today or later. A meal without ingredients is recorded too, so a later edit to it adds nothing.
  - `clear()`: marks every recorded meal as cleared.
- **WeekNeedsRepository**: `save`, `findByWeek`, `findPending` (weeks with something pending).
- Ports: `ShoppingCatalog` (meals with their ingredient ids, ingredients in list order), `ConfirmedMenus`, `Clock`.
- Use cases: `ReconcileWeekNeeds`, `RecoverMissedChanges`, `GetShoppingList`, `ClearShoppingList`.

**Planning**

- `ListOpenConfirmedMenus` use case → `{ week, slots }[]`, with the same slots as the events. No new domain concept.

## Decisions

1. **One aggregate per week. ADR 0012.**
   - Considered: one `ShoppingList` aggregate. Rejected: it would grow with every week and be rewritten on each change.
     "Each ingredient once" is a way of reading the needs, not an invariant.
   - Considered: one aggregate per need. Rejected: "recorded once per meal and week" would span aggregates.
2. **Cleared is stored per meal, and cleared meals are kept after leaving the menu. ADR 0012.**
   - Why: needs of a meal are recorded together and cleared together, so a flag per ingredient would always agree.
     Keeping them is what stops a meal put back from being bought twice.
   - Considered: a "last cleared at" date. Rejected: it can't tell a meal put back from a new one.
3. **Names are joined when the list is read**, over Catalog's `ListMeals` and `ListIngredients`.
   - Considered: copying names into the needs. Rejected: a corrected name would stay wrong until the next clear.
   - Considered: refusing to delete an ingredient while it is pending, as ADR 0011 does for meals. Rejected: a second
     port between contexts for a rare case, and deleting it already says it is not worth buying.
4. **The catch-up asks Planning for its confirmed menus** through `ListOpenConfirmedMenus`.
   - Considered: Planning publishing `MenuConfirmed` again at start-up. Rejected: nothing was confirmed, and later
     subscribers would have to know that.
   - Considered: reusing `GetOpenWeekMenus`. Rejected: it also loads the catalog and served history to build warnings.
   - It runs in Fastify's [`onReady`](https://fastify.dev/docs/latest/Reference/Hooks/#onready) hook, before the first
     request. A failure is logged and the server still starts, as with a failing event handler.
5. **Shopping declares its own `Clock` port**; `buildServer` passes it the same `SystemClock`.
   - Considered: moving `Clock` to the shared kernel. Rejected: one method is cheaper to declare twice than to share.
6. **One table, `week_needs_meals` (week, meal_id, ingredient_ids as JSON, cleared)**, without foreign keys.
   - Departs from [ADR 0005](../../../docs/adr/0005-value-object-collections-in-sqlite.md), which keeps references in a
     table so the database can check them: these point at another context's tables, so it couldn't.
7. **API**: `GET /api/shopping-list` → `[{ id, name, meals: string[] }]`; `POST /api/shopping-list/clear` → 204.
8. **Web**, in `web/shopping/`
   - Copying uses [`navigator.clipboard.writeText`](https://developer.mozilla.org/en-US/docs/Web/API/Clipboard/writeText),
     which needs HTTPS or localhost. If it fails: "No se pudo copiar. Mantén pulsado el nombre para copiarlo."
   - Copied ids go in `localStorage`, not `sessionStorage`, which is lost when the phone closes the app. Ids no longer
     on the list are dropped when it loads.
   - Dialog: "Los ingredientes desaparecen de la lista y no se puede deshacer.", preceded by "Quedan N ingredientes sin
     copiar." when there are any. Empty list: "No hay nada que comprar."

## Risks / Trade-offs

- [A need recorded between opening the list and clearing it is cleared unseen] → Accepted: one planner.
- [Two quick changes to a menu could save in the wrong order] → Accepted: the next change or start-up corrects it.
- [A lost event is recovered only at start-up, and days gone by since then are skipped] → The nightly backup restarts
  the container, so at most one day is missed.
- [The container's time zone decides what "today" is] → Same clock Planning already uses for the current week.

## Migration Plan

- Release `v0.8.0` through the tag workflow. The migration only adds a table.
- The first start records the coming days of menus already confirmed, so part of it may already be bought: clear once.
- **Rollback:** `v0.7.0` ignores the new table. Returning to `v0.8.0` catches up on its own.

## ADRs to write

- `0012-week-needs-aggregate.md`: decisions 1, 2 and 6.
