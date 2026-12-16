# Tasks

Groups 1 and 2 each end with something usable on screen. Tests that prove a scenario carry its exact name.

## 1. Shopping list from confirmed menus

- [x] 1.1 Glossary: add **Week needs**, and **Ingredient need** covers days from today and current names; verify both match the spec
- [x] 1.2 `WeekNeeds.reconcile`; verify `WeekNeeds.test.ts` (a meal recorded once, pending dropped when it leaves the menu, days gone by, same result when repeated, meal without ingredients)
- [x] 1.3 `WeekNeedsRepository`, in memory and SQLite, with its migration; verify `WeekNeedsRepository.test.ts` against both (first save, saving again, only weeks with something pending)
- [x] 1.4 `ReconcileWeekNeeds` with the `ShoppingCatalog` and `Clock` ports; verify `ReconcileWeekNeeds.test.ts` (the scenarios of "Needs of a confirmed menu" and "Pending needs follow the confirmed menu", and "Meal edited after confirming")
- [x] 1.5 `GetShoppingList`; verify `GetShoppingList.test.ts` (the scenarios of "Shopping list", "Renamed ingredient on the shopping list" and "Deleted ingredient leaves the shopping list")
- [x] 1.6 `CatalogShoppingCatalog` over `ListMeals` and `ListIngredients`; verify `CatalogShoppingCatalog.test.ts` and `architecture.test.ts`
- [x] 1.7 Subscribe to the event bus and add `GET /api/shopping-list`; verify `shoppingList.routes.test.ts` (confirm a menu, then replace a meal, over HTTP)
- [x] 1.8 Compra section with the list and its empty and error states; verify `Compra.test.tsx` and `App.test.tsx` (Menú, Compra, Platos)

## 2. Copy and clear

- [x] 2.1 `WeekNeeds.clear` and `ClearShoppingList`; verify `WeekNeeds.test.ts` and `ClearShoppingList.test.ts` (the scenarios of "Clear the shopping list")
- [x] 2.2 `POST /api/shopping-list/clear`; verify `shoppingList.routes.test.ts` (empty afterwards, still empty after a move)
- [x] 2.3 Copiar with its Copiado mark; verify `Compra.test.tsx` (mark kept after remounting, dropped when the ingredient leaves the list, message when copying fails)
- [x] 2.4 Vaciar lista with its dialog; verify `Compra.test.tsx` (count of ingredients not copied, none when all are, marks gone afterwards)
- [x] 2.5 Glossary: **Copy** marks the ingredient in that browser, **Clear list** keeps a meal cleared for its week; verify both match the spec

## 3. Catch-up at start-up

- [x] 3.1 `ListOpenConfirmedMenus` in Planning; verify `ListOpenConfirmedMenus.test.ts` (drafts and past weeks left out, same slots as the events)
- [x] 3.2 `RecoverMissedChanges` with the `ConfirmedMenus` port and its adapter; verify `RecoverMissedChanges.test.ts` (the scenarios of "Missed menu changes are recovered", over Planning's real use case)
- [x] 3.3 Run it in `onReady`; verify `shoppingList.routes.test.ts` (menu confirmed before the server is built, and a failure logged with the server still answering)
- [x] 3.4 Context map: Week needs aggregate, Planning → Shopping start-up query, Shopping reads names when the list is read; verify it matches the design

## 4. Close and release

- [x] 4.1 Write `docs/adr/0012-week-needs-aggregate.md` and note the exception in ADR 0005; verify it lists the options and why one won
- [x] 4.2 Smoke test opens Compra without writing; verify `npm run smoke` against a local server
- [x] 4.3 Bump the version, tag `v0.8.0`, deploy, run the smoke test; verify on a phone, over HTTPS, that Copiar pastes into To Do and the mark is still there on return

## Workflow follow-up

- Run `code-review-and-quality` and `code-simplification` on the diff before calling the change done.
- Archive with `/openspec-archive-change` once ADR 0012 exists and the glossary matches the spec; mark roadmap row 8 archived.
