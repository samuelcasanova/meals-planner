# Context map

Four bounded contexts, built as modules of one Node.js process sharing one SQLite file. Each context owns
its tables; no context reads another's tables or imports another's internals. Terms: [glossary](glossary.md).
The module layout and its reasons are in [ADR 0003](../adr/0003-bounded-contexts-and-module-layout.md).

```mermaid
flowchart LR
  Catalog -- "Meal view (open host service)" --> Planning
  Catalog -- "Meal view" --> Shopping
  Catalog -- "Meal view" --> Announcements
  Planning -- "MenuConfirmed / ConfirmedMenuChanged" --> Shopping
  Planning -- "Open confirmed menus (at start-up)" --> Shopping
  Planning -- "Confirmed slots view" --> Announcements
  Announcements -- "ACL" --> HA[(Home Assistant)]
```

## Contexts

| Context | Owns | Kind | Aggregates |
|---|---|---|---|
| **Catalog** | Meals, ingredients, placement, announcement settings | Supporting; mostly CRUD with a few invariants | Meal, Ingredient |
| **Planning** | Week menus, generation, suggestions, served history | **Core**: where the real rules are | Week menu |
| **Shopping** | Ingredient needs and their pending/cleared lifecycle | Supporting, event-driven | Week needs |
| **Announcements** | Announcement worker, deliveries | Supporting, best effort, owns the only outside integration | Announcement delivery |

## Relationships

| Upstream → downstream | Pattern | How |
|---|---|---|
| Catalog → Planning | Customer/supplier, open host service | Catalog publishes a read-only *meal view* (id, name, category, active, placement, ingredients, announcement setting). Planning shapes it to its needs through its own `MealCatalog` port, adapted over Catalog's `ListMeals` in Planning's infrastructure; Catalog keeps the view stable. |
| Planning → Catalog | Port that Planning implements | Deleting a meal asks whether it is in use. Catalog declares a `MealUsage` port in its application layer; Planning answers from its confirmed menus and open drafts ([ADR 0011](../adr/0011-catalog-asks-through-a-port-planning-implements.md)). Neither imports the other's internals. |
| Catalog → Shopping | Same open host service | Shopping records a meal's ingredients when its menu is confirmed or changed, and editing the meal never changes them. Meal and ingredient names are read each time the list is read. Shopping asks through its own `ShoppingCatalog` port, adapted over `ListMeals` and `ListIngredients`. |
| Catalog → Announcements | Same open host service | The worker reads the meal's current announcement setting each minute, so edits apply to the next announcement with nothing to update. |
| Planning → Shopping | Domain events (published language) | On `MenuConfirmed` / `ConfirmedMenuChanged`, Shopping reconciles that week's needs from the full slot list: an ingredient already pending is not added again; a meal removed before clearing drops its pending needs; cleared needs stay cleared. |
| Planning → Shopping | Customer/supplier, open host service | When the app starts, Shopping asks for the confirmed menus of the open weeks (`ListOpenConfirmedMenus`, through its `ConfirmedMenus` port) and reconciles them, to recover lost events. |
| Planning → Announcements | Customer/supplier, open host service | Planning publishes a *confirmed slots view* (slots of confirmed menus in a time range). The worker queries it; no events, no stored schedule. |
| Announcements → Home Assistant | Anti-corruption layer | A *speaker* port with one operation (say text). The adapter calls an HA script over REST; entity names, voice and volume stay in HA. |

## Shared kernel

Kept deliberately tiny, changed only with all contexts in view:

- `MealId`, `IngredientId` (Shopping keys needs and destinations by it), `WeekId` (the Monday's date), `Mealtime` (`lunch` 13:00, `dinner` 21:00), `Weekday` (Catalog's placement and Planning's slots compare it), `SlotRef` (week + date + mealtime).

## Integration rules

- Events are dispatched in-process after the publishing transaction commits; handlers reconcile from the
  full slot list, so handling an event twice is harmless.
- Delivery is not guaranteed: if the process dies between commit and dispatch the event is lost, so Shopping
  reconciles the confirmed menus of the open weeks on start-up ([ADR 0010](../adr/0010-events-in-process-without-an-outbox.md)).
- No in-memory timers: the announcement worker re-derives what is due every minute from stored state.

## Open points (for the owning change's design)

None.
