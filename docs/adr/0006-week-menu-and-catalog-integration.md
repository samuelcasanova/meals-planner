# 0006: Week menu aggregate and how Planning reads Catalog

- Status: Accepted
- Date: 2026-12-15

## Context

Planning needs meals' placement to generate a menu, and their names and categories to show it. Catalog owns all of that. Design: [planning-generate-draft](../../openspec/changes/archive/2026-12-15-planning-generate-draft/design.md).

## Decision

### The week menu is one aggregate per week, with its 14 slots inside

- Considered: one aggregate per slot. Rejected: "no meal twice in a week" and "exactly 14 slots" would need a rule across aggregates.
- Considered: one aggregate for all weeks. Rejected: every edit would lock the whole plan, the shape [ADR 0003](0003-bounded-contexts-and-module-layout.md#meal-is-its-own-aggregate) rejected for meals.
- Why: a week is the unit people plan and the unit the invariants cover. The aggregate is immutable and every change returns a new `WeekMenu`.
- A slot holds a meal, is empty (a person's choice) or is unfilled (generation found nothing). Only a slot with a meal can be pinned, so a pinned slot without a meal cannot be built.

### Planning reads Catalog through its own port, adapted over Catalog's application layer

- Considered: Planning running SQL on `meals`. Rejected: no context reads another's tables.
- Considered: Planning's domain importing Catalog's `MealView`. Rejected: `src/architecture.test.ts` keeps a domain to its own context and the shared kernel.
- Considered: the web page joining names and categories from `/api/meals` and the menu API returning ids only. Rejected: every client of the menu would repeat the join, and a meal missing from the catalog would become each client's problem.
- Why: `MealCatalog` is a port in Planning's domain. `CatalogMealCatalog` in Planning's infrastructure calls `ListMeals` and maps `MealView` to `PlannableMeal` plus the display fields (an anti-corruption layer). Only that adapter knows Catalog. Names and categories are joined when a menu is read, so renames show everywhere.

### No foreign key from a slot to a meal

- Why: a foreign key would tie Planning's schema to Catalog's tables, and each context owns its tables.
- Safety net: a unique index on `(week, meal_id)` refuses a meal twice in a week.
- Cost: nothing stops a meal being deleted while a draft holds it. Settled in [ADR 0011](0011-catalog-asks-through-a-port-planning-implements.md): deleting is refused while a meal is served or in an open week's draft, so reading an open menu no longer fails for that reason.

### `Weekday`, `WeekId` and `SlotRef` join the shared kernel

- Considered: Planning mapping weekday strings itself. Rejected: it would copy the list of allowed values, which should be listed once.
- Why: Catalog's placement and Planning's slots both compare weekdays, and `WeekId` and `SlotRef` are what Planning, Shopping and Announcements will exchange.
- `Weekday` moved out of Catalog's domain for this.

## Consequences

- Planning's generator is covered by tests that run without Catalog, a database or a server.
- Catalog keeps `MealView` stable; a change to it touches one adapter in Planning.
