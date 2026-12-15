# Proposal

## Why

First Planning change: roadmap row 5, following
[interview-outcome.md#planning](../../../docs/inputs/interview-outcome.md#planning).

## What Changes

- **Menú semanal** at `/menu` becomes the start page, with Semana actual and Semana siguiente.
- **Generar otro menú**, next week only. The first generation creates the menu; before it, slots can't be changed.
- Each slot gets the meal unserved for longest, with some randomness. A slot that no meal fits stays **unfilled**, and
  the screen asks for more meals. This replaces "generation fails" in [specs.md §5.2](../../../docs/inputs/specs.md).
- **Fijar** and **Comemos fuera / Poner plato** on both weeks. Poner plato fills one slot as generation would.
- Served history stays empty until `planning-confirm`, so until then generation is purely random.

## Capabilities

### New Capabilities

- `planning/week-menu`: open weeks, the week menu, pinned, empty and unfilled slots.
- `planning/menu-generation`: generation rules, how a meal is chosen, filling one slot.

### Modified Capabilities

None.

## Bounded contexts and terms

- **Planning**, reading Catalog's meal view. Shared kernel: `Weekday` (moved), `WeekId`, `SlotRef`.
- Glossary: new **Open week**, **Unfilled slot** (Sin opciones), **Score**, **Fill slot** (Poner plato); **Generate**
  and **Slot** change; **Empty slot** is labelled "Comemos fuera" instead of "Sin plato".

## Out of scope

- Replace, move, rule warnings, undo (→ `planning-edit-menu`).
- Confirm, served history data, events (→ `planning-confirm`).
- Two-column PC layout; category summary strip.

## Assumptions

- Server's local date, with `TZ=Europe/Madrid` in the image.
- Emptying a pinned slot unpins it. Only a slot holding a meal can be pinned.
- Regenerating tries unfilled slots again, but never touches a Comemos fuera.

## Impact

- API under `/api/week-menus`; Planning migration `0001`; `src/apps/web/planning/`.
- Docs: glossary, context map, roadmap, ADR 0006.

## Open questions

None blocking.
