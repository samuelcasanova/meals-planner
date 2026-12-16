# 0013: A fixed meal is part of its placement

- Status: Accepted
- Date: 2026-12-16

## Context

Some meals go in the same slot every week, and the score works against a meal served the week before. Design: [weekly-fixed-meals](../../openspec/changes/archive/2026-12-16-weekly-fixed-meals/design.md).

## Decision

Catalog's `Placement` has a `fixed` flag. A fixed placement has one weekday, one mealtime and repeat gap 1, and Planning chooses that meal before looking at the score.

- Considered: a Planning aggregate mapping each slot to a meal. It makes two meals in one slot impossible and allows a fixed "Comemos fuera", but needs a table, a screen and a rule for deleted meals.
- Why the flag won: a fixed slot is always one meal, and "where the generator may put a meal" is already placement.
- Considered: a separate `fixedSlot` field. Rejected: it could contradict the weekdays and mealtimes.
- Considered: keeping the stored repeat gap and skipping that rule for fixed meals. Rejected: generation and warnings would each need the exception.

## Consequences

- One fixed meal per slot is a rule across aggregates, checked before saving, with no database constraint behind it.
- An inactive meal keeps its slot.
- A meal that is no longer fixed has repeat gap 1 until someone changes it.
- A fixed "Comemos fuera", or meals that take turns in a slot, would need the Planning aggregate after all.
