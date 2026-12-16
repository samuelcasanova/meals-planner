# Design

## Context

- Requirements: [meals](specs/catalog/meals/spec.md), [menu-generation](specs/planning/menu-generation/spec.md).
- Placement already reaches Planning whole: `CatalogMealCatalog` spreads it into `PlannableMeal`.
- `MenuGenerator` serves both generating and filling, so one change covers the two.

## Goals / Non-Goals

**Goals:** rule warnings, suggestions and moving work for fixed meals with no change to their code.

**Non-Goals:** changing menus that already exist when a meal is fixed or unfixed.

## Domain model

**Catalog** owns the concept.

- **Placement** (VO) gains `fixed`. `Placement.from` rejects a fixed placement with more than one weekday or mealtime
  (`FixedMealNeedsOneSlotError`) and sets its repeat gap to 1. With none, the existing "required" errors apply.
- `Placement.hasSameFixedSlotAs(other)`: both fixed, same weekday and mealtime.
- **FixedSlotAvailability** (domain service, like `MealNameUniqueness`): looks for another meal with the same fixed slot
  and throws `FixedSlotTakenError` with its name. `AddMeal` and `EditMeal` call it before saving.
- No new aggregate, repository method or domain event.

**Planning** reads it through the meal view (customer/supplier, unchanged).

- `PlannableMeal` gains `fixed`.
- `MenuGenerator`: of the candidates for a slot, the fixed one wins; otherwise the highest score.

## Decisions

1. **A flag on the meal's placement, not a list of fixed slots in Planning. ADR 0013.**
   - Considered: a Planning aggregate mapping each slot to a meal. It makes two meals in one slot impossible and allows a
     fixed "Comemos fuera", but needs a table, a screen and a rule for deleted meals.
   - Why: fixed nights are always one meal, and "where the generator may put a meal" is already placement.
   - Cost: one fixed meal per slot is a rule across aggregates, checked before saving.
2. **A flag over the existing weekdays and mealtimes, not a separate `fixedSlot` field.**
   - Considered: `fixedSlot: { weekday, mealtime }`. Rejected: it could contradict the weekdays and mealtimes, and
     warnings would have to read both.
3. **Repeat gap 1 instead of an exception to the repeat gap rule.**
   - Considered: keeping the stored gap and skipping the rule for fixed meals. Rejected: generation and warnings would
     each need the exception.
   - Why: served history only holds earlier weeks, so gap 1 is never broken.
   - Cost: the previous gap is lost. A meal that is no longer fixed has gap 1 until it is changed.
4. **The generator's slot order doesn't change.** A fixed meal fits one slot only, so no other slot can take it first.
5. **An inactive meal keeps its slot.** Considered: freeing it. Rejected: reactivating would then need the same check and
   a way to solve the clash.
6. **The rule is checked over `findAll`, with no unique index.**
   - Considered: a partial unique index as a safety net. Rejected: `SqliteMealRepository.save` reports every unique
     violation as a repeated name, so the message would be wrong.
   - Why: one process and a few dozen meals.
7. **API:** `placement.fixed` (boolean, required) in the meals contract. New errors: 400 `fixed-meal-needs-one-slot`,
   409 `fixed-slot-taken`.
8. **Web**, in `PlacementFields`:
   - "Todas las semanas" is a checkbox at the top of "Dónde puede ir". Ticked, the mealtime and day groups become radio
     groups ("Día", not "Días") and "No repetir hasta pasadas" is hidden.
   - Ticking keeps a group's value only if it has exactly one; otherwise it clears it, so the app never picks the slot.
     Unticking keeps the chosen day and mealtime.
   - Under the groups, once both are chosen: "Sale todas las semanas: domingo, cena." With a season: "Sale todas las
     semanas de su temporada: lunes, cena."
   - A taken slot replaces that line with "El viernes en la cena ya sale Embutidos todas las semanas.", worked out from
     the meals list without counting the meal being edited. On a 409 the list is fetched again, so the line appears then
     too.
   - The messages for a missing mealtime or day ask for one, not "las dos" or "al menos".
   - Platos shows "Domingo, cena · todas las semanas" in place of the mealtimes. "Inactivo" still wins.

## Risks / Trade-offs

- [Rebuilding `meals` in the migration would empty `meal_ingredients`, which cascades on delete] → Add the column with
  [`ALTER TABLE … ADD COLUMN`](https://www.sqlite.org/lang_altertable.html#alter_table_add_column), which needs a
  default for a `NOT NULL` column.
- [A swapped-out fixed meal comes back on Generar otro menú if the slot isn't pinned] → Same as any other slot.

## Migration Plan

- Catalog migration `0005-fixed-meals.sql`: `fixed INTEGER NOT NULL DEFAULT 0 CHECK (fixed IN (0, 1))`. Every existing
  meal starts not fixed.
- Release `v0.9.0` through the tag workflow. Rollback is the previous image, which ignores the column.

## ADRs to write

- `0013-fixed-meals-are-part-of-placement.md`: decision 1.
