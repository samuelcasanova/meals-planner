# Proposal

## Why

Roadmap row 6. After generating, the only way to change a meal is to empty its slot and let the rules fill it again.

## What Changes

- **Suggestions put fitting meals first**; rule-breaking ones only fill the places left. The mockup ignored placement.
- **New: search** for any other active meal, so the choice isn't limited to the 5.
- **Rule warnings** show before choosing and stay on the slot while the rule is broken. They follow the meal's current
  placement, so editing a meal in Platos can add or clear one.
- **Mover a…** swaps whole slots, so a Comemos fuera can be moved too.
- **No undo**, unlike the mockup: a mistake is corrected with another replace or move.

## Capabilities

### New Capabilities

- `planning/menu-editing`: replace, suggestions, search, move, rule warnings.

### Modified Capabilities

None.

## Bounded contexts and terms

- **Planning** only, using Catalog's existing meal search.
- Glossary: new **Replacement**; **Replace**, **Suggestion**, **Move** and **Rule warning** change; **Undo** is removed.

## Out of scope

- Moving between weeks.
- Two-column PC layout, category summary strip.
- Served history data (→ `planning-confirm`).

## Assumptions

- Empty and unfilled slots can be replaced too, labelled **Elegir plato**, next to Poner plato (which chooses for you).
- A replaced slot keeps its pin or lack of one. Unpinned, Generar otro menú changes it again.
- Equally good suggestions come in random order. Nothing counts as served until menus can be confirmed, so
  alphabetical order would repeat the same 5.
- A deactivated meal already in the menu gets no warning, and can be moved but not chosen again.

## Impact

- API under `/api/week-menus`; `src/apps/web/planning/`. No migration.
- Glossary, roadmap, ADR 0009.

## Open questions

None blocking.
