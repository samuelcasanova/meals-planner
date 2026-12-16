# 0012: Ingredient needs are recorded in one aggregate per week

- Status: Accepted
- Date: 2026-12-16

## Context

Shopping records what confirmed menus need. A meal's ingredients must be recorded once per week, keep what they were when recorded, and stay cleared once bought. Design: [shopping-staging-list](../../openspec/changes/archive/2026-12-16-shopping-staging-list/design.md).

## Decision

### `WeekNeeds`, one aggregate per week

- It holds the week's recorded meals, each with its ingredient ids and a cleared flag.
- Considered: one `ShoppingList` aggregate. Rejected: it would grow with every week and be rewritten on each change. "Each ingredient once" is a way of reading the needs, not an invariant.
- Considered: one aggregate per need. Rejected: "recorded once per meal and week" would span aggregates.

### Cleared is stored per meal, and cleared meals are kept after they leave the menu

- The needs of a meal are recorded together and cleared together, so a flag per ingredient would always agree.
- Keeping them is what stops a meal that is put back from being bought twice.
- Considered: a "last cleared at" date. Rejected: it can't tell a meal put back from a new one.

### One table, `week_needs_meals`, with the ingredient ids as JSON and no foreign keys

- This departs from [ADR 0005](0005-value-object-collections-in-sqlite.md), which keeps references in a table so the database can check them. These point at Catalog's tables, which Shopping's schema must not depend on, so the database could not check them.

## Consequences

- `findByWeek` answers empty needs for a week with nothing recorded: the table cannot tell the two apart.
- An ingredient deleted from Catalog stays recorded. The list leaves it out when it is read.
- Cleared meals accumulate, a few rows a week, and nothing removes them.
- State per ingredient, such as ticking or syncing one item, would need a new table.
