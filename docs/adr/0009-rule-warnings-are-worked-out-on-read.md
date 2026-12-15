# 0009: Rule warnings are worked out on every read

- Status: Accepted
- Date: 2026-12-15

## Context

A person may put a meal in a slot that breaks a generation rule, and the menu shows a rule warning. The warning depends on the meal's placement, which Catalog owns and a person can edit afterwards, and on served history, which grows once menus can be confirmed. Design: [planning-edit-menu](../../openspec/changes/planning-edit-menu/design.md).

## Decision

- Considered: storing the warnings with the slot when it is edited. Rejected: they go stale when a placement changes, so the menu would show a warning the meal no longer deserves, or hide a new one. It also needs a migration, and a second place that knows the rules.
- Considered: storing only that the slot was edited by hand. Rejected: it says nothing about which rule, and generated slots can break a rule too once a placement changes.
- Chosen: `PlannableMeal.findWarnings(slot, lastServed)` returns the rules a meal breaks in a slot. Generation, suggestions, the move preview and the week menu view all use it, so each rule is written once. The view calls it every time a menu is read.
- A meal that is inactive has no warnings: it is already in the menu and cannot be chosen again.

## Consequences

- Every use case that returns a week menu needs `ServedHistory`, which they receive as a port.
- Reading a menu costs a catalog read and a history query for each week shown, and a search reads the catalog a second time. Acceptable for 14 slots and one planner.
- Editing a meal in Catalog changes the warnings of every open menu holding it, with nothing to update.
- Row 7 (`planning-confirm`) replaces `NoServedHistory` with real data and the repeat-gap warning starts to appear, with no change here.
