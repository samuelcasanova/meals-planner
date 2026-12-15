# Proposal

## Why

Roadmap row 7. Nothing counts as served yet, so the repeat gap and suggestion ranking have no data, and Shopping
(row 8) has nothing to react to.

## What Changes

- **Confirmar menú** on both weeks, behind a dialog because there is no way back. The dialog counts the slots without
  options, which don't block it.
- **Generar otro menú disappears once confirmed**; slots are still changed one by one.
- **Served history is real**: existing rules, warnings and suggestions start using it.
- **`MenuConfirmed` and `ConfirmedMenuChanged` are published**, with no subscriber until row 8.
- **Eliminar** in Editar plato, refused while the meal is in a confirmed menu or in an open week's draft.

## Capabilities

### New Capabilities

- `planning/menu-confirmation`: confirming, what counts as served, the two events, meals in use.

### Modified Capabilities

- `planning/menu-generation`: only a draft can be generated again.
- `catalog/meals`: delete a meal that is not in use.

## Bounded contexts and terms

- **Planning**, and **Catalog** for deleting.
- Glossary: new **Confirm**, **Meal in use**, **Delete**; **Generate**, **Served** and `ConfirmedMenuChanged` change.

## Out of scope

- Confirmed slots view: moves from this row to `announcements-scheduling`.
- Anything that reacts to the events (→ `shopping-staging-list`).
- Seeing past weeks.

## Assumptions

- The current week can be confirmed too, if forgotten on Friday. Once its week has passed, a draft stays a draft and
  its meals never count as served.
- A meal taken out of a confirmed menu is no longer served that week. It can be put back, and then counts as served
  again, or be deleted if nothing else holds it.
- Pinning in a confirmed menu publishes nothing: no meal changes.

## Impact

- API: confirm a menu, delete a meal. No migration, but rollback needs care ([design](design.md#migration-plan)).
- Glossary, context map, roadmap, ADRs 0010 and 0011.

## Open questions

None blocking.
