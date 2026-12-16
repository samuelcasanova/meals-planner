# Proposal

## Why

Roadmap row 8. Confirming a menu publishes events that nobody reads yet, so ingredients are still copied by eye from the
menu.

## What Changes

- **Compra**, a new section between Menú and Platos: the shopping list, alphabetical, with the meals that need each
  ingredient.
- **Copiar** marks the row "Copiado". The mark lives in that browser and survives a reload.
- **Vaciar lista**, behind a dialog because there is no undo. It counts the ingredients not copied yet, without blocking.
- The list follows confirmed menus, and catches up at start-up if an event was lost.

## Capabilities

### New Capabilities

- `shopping/shopping-list`: which needs a confirmed menu creates, how they follow its changes, and clearing.

### Modified Capabilities

None.

## Bounded contexts and terms

- **Shopping**, its first code. **Planning** gains one query, for the catch-up.
- Glossary: new **Week needs**; **Ingredient need**, **Copy** and **Clear list** change.

## Decided with you (2026-12-16)

- A meal cleared, removed and put back in the same week stays cleared.
- Only slots from today onwards create needs. Those already pending stay until the list is cleared.

## Assumptions

- The same meal in another week is a new need, even just after clearing.
- Renaming a meal or ingredient shows on the list. Deleting an ingredient takes it off.
- All of today counts, lunch included, whatever the time.

## Out of scope

- Adding, ticking or removing single items.
- Destinations and Microsoft To Do (→ `shopping-todo-sync`).
- Showing which day or week a meal is for.

## Impact

- API: read and clear the list. One new table.
- Glossary, context map, ADR 0012.

## Open questions

None blocking.
