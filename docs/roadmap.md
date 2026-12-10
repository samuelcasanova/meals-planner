# Roadmap

The order of OpenSpec changes, one line each. Not a task list: tasks live only in `openspec/changes/<name>/`.
Propose the first change not yet archived; mark it archived here when it is.
Decisions behind the order: [interview-outcome.md](inputs/interview-outcome.md).

## MVP

| # | Change | Context | Scope | Status |
|---|---|---|---|---|
| 1 | `catalog-walking-skeleton` | Catalog | Add a meal (name, colour) and list it, through every layer, deployed | Archived 2026-12-10 |
| 2 | `catalog-meal-details` | Catalog | Ingredients with autocomplete, placement (mealtimes, days, season, gap), search and colour filter, rename, deactivate instead of delete | Next |
| 3 | `catalog-seed-import` | Catalog | One-off import of `seed/meals.yaml` into an empty catalog | Waits for the fridge-magnets photo |
| 4 | `planning-generate-draft` | Planning | Week menu, generate the next week's draft obeying the generation rules, pinned and empty slots | Planned |
| 5 | `planning-edit-menu` | Planning | Replace with suggestions, move (swap), rule warnings, undo | Planned |
| 6 | `planning-confirm` | Planning | Confirm, served history, publish `MenuConfirmed` / `ConfirmedMenuChanged`, confirmed slots view | Planned |
| 7 | `shopping-staging-list` | Shopping | Ingredient needs from confirmed menus, per-ingredient copy, clear list | Planned |
| 8 | `announcements-speaker` | Catalog, Announcements | Per-meal announcement setting, "Probar" through Home Assistant | Planned |
| 9 | `announcements-scheduling` | Announcements | Minute worker, deliveries (sent/failed), Avisos screen | Planned |

## After the MVP

| # | Change | Context | Scope | Status |
|---|---|---|---|---|
| 10 | `shopping-todo-sync` | Shopping | Microsoft To Do integration (Graph, anti-corruption layer), ingredient destinations (~7 lists), list grouped by destination | Deferred |
