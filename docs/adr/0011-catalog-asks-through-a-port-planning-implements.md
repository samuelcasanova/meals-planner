# 0011: Catalog asks "is this meal in use?" through a port that Planning implements

- Status: Accepted
- Date: 2026-12-15

## Context

Deleting a meal is allowed only when Planning has no use for it. Until now Planning depended on Catalog and never the other way round; this is the first time Catalog needs an answer from Planning. Design: [planning-confirm](../../openspec/changes/archive/2026-12-16-planning-confirm/design.md).

## Decision

- Chosen: `MealUsage` is a port in `catalog/application/`, the only folder other contexts may import. Planning's `FindMealUse` use case answers (`served`, `open-week` or nothing, served winning), behind `PlanningMealUsage` in Planning's infrastructure. `buildServer` wires the two, so neither context imports the other's internals and Catalog's tests run with a stub.
- Considered: Catalog calling Planning's application layer. Rejected: Planning already depends on Catalog's, so the two would depend on each other.
- Considered: Catalog keeping a "served" flag fed by events. Rejected: a copy that goes wrong if an event is lost ([ADR 0010](0010-events-in-process-without-an-outbox.md)).
- Considered: a foreign key from a slot to a meal, so the database refuses. Rejected in [ADR 0006](0006-week-menu-and-catalog-integration.md): it ties Planning's schema to Catalog's tables, and it cannot tell a draft from a confirmed menu.
- A meal in use is refused, not deleted with its slots left unfilled: a served meal is history, and an open draft should be changed by a person first.

## Consequences

- Deleting asks Planning at the moment of the request. A meal put in a menu while it is being deleted is accepted as a risk: one planner, one process.
- A past draft never confirmed keeps the id of a deleted meal, and reading it would fail with `MealMissingFromCatalogError`. Nothing reads past drafts; showing past weeks would have to handle it.
- Any later question Catalog has for another context follows the same shape: a port in `catalog/application/`, implemented by the other context.
