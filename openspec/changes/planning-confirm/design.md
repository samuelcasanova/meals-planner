# Design

## Context

- Requirements: [menu-confirmation](specs/planning/menu-confirmation/spec.md),
  [menu-generation](specs/planning/menu-generation/spec.md), [meals](specs/catalog/meals/spec.md).
- `WeekMenu` already carries `status`, and `ServedHistory` is already a port everywhere it is needed; only
  `NoServedHistory` implements it.
- Every slot change goes through `ChangeOpenWeekMenu`, which holds the menu before and after the change.
- Planning depends on Catalog, never the other way round. Deleting a meal is the first time Catalog needs an answer from
  Planning.

## Goals / Non-Goals

**Goals:** no slot change can forget to publish its event. Row 8 adds a subscriber without touching Planning's use cases.

**Non-Goals:** guaranteed event delivery (decision 2); optimistic locking.

## Domain model

**Planning**

- **MenuStatus** gains `confirmed`.
- **WeekMenu**, still the only aggregate:
  - `confirm()`: raises `MenuAlreadyConfirmedError` when confirmed.
  - `regenerate()`: raises the same error when confirmed, so the rule sits with the state it depends on.
  - `deriveEventSince(previous)`: the event, if any, that a change produced (decision 1).
- **WeekMenuEvent** (domain events): `MenuConfirmed` | `ConfirmedMenuChanged`, each with `week` and 14 slots
  `{ date, mealtime, mealId | null }`, in plain strings because other contexts will read them.
- **WeekMenuEventPublisher** port: `publish(event)`.
- **ServedHistory** gains `isServed(mealId)`, for any week.

**Catalog**

- `DeleteMeal` use case; `MealRepository.remove(id)`; `MealServedError`, `MealInOpenWeekError`.
- **MealUsage** port (decision 3): `findUse(mealId)` → `served`, `open-week` or nothing. A meal in both is `served`.

## Decisions

1. **The event is derived by comparing the menu before and after the change**, in `ChangeOpenWeekMenu`, after saving.
   - Considered: the aggregate collecting its own events. Rejected: `WeekMenu` is immutable and a stored copy would keep
     its events, so they could be published twice.
   - Considered: each use case publishing its own. Rejected: six places to remember, and each would repeat "did a meal
     change?".
   - The use cases receive `ChangeOpenWeekMenu` instead of building it from five ports. `ConfirmWeekMenu` is one more.
2. **Events are dispatched in-process after the commit, without an outbox. ADR 0010.** Closes the open point in the
   [context map](../../../docs/domain/context-map.md).
   - If the process dies between commit and dispatch, the event is lost. Row 8 covers it: Shopping reconciles the
     confirmed menus of the open weeks on start-up, which works because events carry the full slot list.
   - Considered: an outbox table. Rejected: a table, a poller and a clean-up for a gap of milliseconds with one planner.
   - Considered: running handlers in the same transaction. Rejected: an error in Shopping would undo a menu change.
   - `InProcessEventBus` in `src/platform/events/`: `publish` awaits each handler, so the list is up to date when the
     request answers. A handler that fails is logged, and neither the request nor the other handlers fail.
   - Considered: Node's `EventEmitter`. Rejected: it calls listeners synchronously and ignores what they return, and its
     docs warn against [async handlers](https://nodejs.org/api/events.html#capture-rejections-of-promises).
3. **Catalog declares the `MealUsage` port and Planning implements it. ADR 0011.**
   - The port sits in `catalog/application/`, the only folder other contexts may import. Planning's `FindMealUse` use
     case answers, behind an adapter in Planning's infrastructure; `buildServer` wires it.
   - Considered: Catalog calling Planning's application layer. Rejected: the two contexts would depend on each other.
   - Considered: Catalog keeping a "served" flag fed by events. Rejected: a copy that goes wrong if an event is lost.
   - Considered: a foreign key, already rejected in
     [ADR 0006](../../../docs/adr/0006-week-menu-and-catalog-integration.md).
4. **Served history is a query on confirmed menus, not a table.** `SqliteServedHistory` takes the latest confirmed week
   per meal. Considered: a table written on confirm. Rejected: every later change would have to correct it.
   - `InMemoryServedHistory` reads the in-memory menus; one contract test covers both. `NoServedHistory` is removed.
5. **API**
   - `POST /api/week-menus/:week/confirm` → the week menu. New error, also from `generate`: 409 `menu-already-confirmed`.
   - `DELETE /api/meals/:id` → 204; 409 `meal-served` or `meal-in-open-week`.
6. **Web**
   - Menú semanal: "Confirmar menú" while the menu is a draft. The banner reads "Confirmado." afterwards, and Generar
     goes away.
   - Dialog: "Ya no podrás generar otro menú ni volver al borrador. Los platos se pueden seguir cambiando.", preceded by
     "Quedan N huecos sin opciones." when there are any. `GenerateDialog` becomes `ConfirmDialog` in
     `web/shared/`, also used by Eliminar plato.
   - Editar plato: "Eliminar plato" below the form, with a dialog, then back to Platos.
   - Refusals: "Este plato está en un menú confirmado y no se puede eliminar. Puedes desactivarlo." and "Este plato está
     en el borrador de una semana abierta. Cámbialo allí antes de eliminarlo."

## Risks / Trade-offs

- [Forgetting to confirm loses that week's served history] → The current week can still be confirmed until Sunday.
- [A past draft keeps the id of a deleted meal, and reading it would fail] → Nothing reads past drafts. Showing past
  weeks would have to handle it.
- [A meal put in a menu while it is being deleted] → Accepted: one planner, one process.

## Migration Plan

- No schema change: `status` has no list of values in the database. Release `v0.7.0` through the tag workflow.
- **Rollback:** `v0.6.0` rejects the status `confirmed`, so Menú semanal would not load while an open week is confirmed.
  Set those rows of `week_menus` back to `draft` first, or restore the nightly backup.

## ADRs to write

- `0010-events-in-process-without-an-outbox.md`: decisions 1 and 2.
- `0011-catalog-asks-through-a-port-planning-implements.md`: decision 3; also note in ADR 0006 that its open cost is
  settled.
