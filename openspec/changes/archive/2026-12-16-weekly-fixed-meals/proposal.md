# Proposal

## Why

Some meals are eaten in the same slot every week. Placement can only allow them there, and the score works against
them: a meal served last week scores under 4, so any meal not served for 4 weeks beats it.

## What Changes

- A meal can be **fixed**: its placement then has exactly one weekday and one mealtime, and repeat gap 1.
- Two meals cannot be fixed to the same slot. An inactive meal keeps its slot.
- Generating and filling put the fixed meal in its slot, ahead of the score.
- The meal form asks for one day and one mealtime, says where the meal goes, and names the meal that already has that
  slot. Platos shows the slot of each fixed meal.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `catalog/meals`: placement can be fixed, one fixed meal per slot.
- `planning/menu-generation`: a fixed meal is chosen before the score is used.

## Bounded contexts and terms

- **Catalog** owns the setting; **Planning** reads it.
- Glossary: new **Fixed meal** ("Todas las semanas"), unlike **Pinned** ("Fijado", one week only). **Placement** changes.

## Out of scope

- Fixed "Comemos fuera", and slots that alternate between meals.
- Two fixed meals sharing a slot in different seasons.
- Marking fixed meals on the Menú semanal screen, or ranking them first in suggestions.

## Assumptions

- A slot is a weekday and a mealtime, so Sunday lunch and Sunday dinner can each have a fixed meal.
- Out of season or inactive, the slot is generated as any other.
- Menus already generated don't change until they are generated again.

## Impact

- Meals API gains a field and two errors; one Catalog migration; `src/apps/web/catalog/`; `MenuGenerator`.
- Glossary, roadmap, ADR 0013.

## Open questions

None.
