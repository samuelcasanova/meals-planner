# Roadmap

The order of OpenSpec changes, one line each. Not a task list: tasks live only in `openspec/changes/<name>/`.
Propose the first change not yet archived; mark it archived here when it is.
Decisions behind the order: [interview-outcome.md](inputs/interview-outcome.md).

## MVP

| # | Change | Context | Scope | Status |
|---|---|---|---|---|
| 1 | `catalog-walking-skeleton` | Catalog | Add a meal (name, colour) and list it, through every layer, deployed | Archived 2026-12-10 |
| 2 | `catalog-ingredients` | Catalog | Closed ingredient list: add, rename, list | Archived 2026-12-11 |
| 3 | `catalog-meal-details` | Catalog | Ingredients picked from the list, placement (mealtimes, days, season, gap), search and colour filter, rename, deactivate and reactivate | Archived 2026-12-14 |
| 4 | `catalog-seed-import` | Catalog | One-off import of `seed/meals.json` into an empty catalog | Archived 2026-12-14 |
| 5 | `planning-generate-draft` | Planning | Week menu, generate the next week's draft obeying the generation rules, pinned and empty slots | Archived 2026-12-15 |
| 6 | `planning-edit-menu` | Planning | Replace with suggestions and search, move (swap), rule warnings | Archived 2026-12-15 |
| 7 | `planning-confirm` | Planning | Confirm, served history, publish `MenuConfirmed` / `ConfirmedMenuChanged`, delete a never-served meal | Archived 2026-12-16 |
| 8 | `shopping-staging-list` | Shopping | Ingredient needs from confirmed menus, per-ingredient copy, clear list | Archived 2026-12-16 |
| 9 | `announcements-speaker` | Catalog, Announcements | Per-meal announcement setting, "Probar" through Home Assistant | Planned |
| 10 | `announcements-scheduling` | Announcements | Confirmed slots view, minute worker, deliveries (sent/failed), Avisos screen | Planned |

## After the MVP

| # | Change | Context | Scope | Status |
|---|---|---|---|---|
| 11 | `shopping-todo-sync` | Shopping | Microsoft To Do integration (Graph, anti-corruption layer), ingredient destinations (~7 lists), list grouped by destination | Deferred |
| 12 | `weekly-fixed-meals` | Catalog, Planning | Meals fixed to one slot every week | Archived 2026-12-16 |
