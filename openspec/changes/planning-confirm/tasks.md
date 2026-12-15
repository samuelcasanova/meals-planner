# Tasks

Groups 1, 2 and 4 each end with something usable on screen. Tests that prove a scenario carry its exact name.

## 1. Confirm a menu

- [ ] 1.1 `confirmed` status, `WeekMenu.confirm` and the refusal in `regenerate`; verify `WeekMenu.test.ts` (confirmed twice, slot changes keep the status)
- [ ] 1.2 Use cases receive `ChangeOpenWeekMenu` instead of building it, no behaviour change; verify the existing planning tests pass with only their setup changed
- [ ] 1.3 `ConfirmWeekMenu`; verify `ConfirmWeekMenu.test.ts` (first two scenarios of "Confirm a week menu"), `ReplaceMeal.test.ts` ("Meal replaced after confirming") and `GenerateWeekMenu.test.ts` ("Confirmed menu cannot be generated again")
- [ ] 1.4 A confirmed menu saved and read again; verify `WeekMenuRepository.test.ts` against both implementations
- [ ] 1.5 `POST …/confirm` and 409 `menu-already-confirmed`, also from `generate`; verify `weekMenus.routes.test.ts`
- [ ] 1.6 Confirmar menú with its dialog, the Confirmado banner and no Generar once confirmed; verify `MenuSemanal.test.tsx` (notice with and without unfilled slots, current week too)
- [ ] 1.7 Glossary: add **Confirm**, and **Generate** applies to drafts only; verify both match the specs

## 2. Served history

- [ ] 2.1 `InMemoryServedHistory` and `SqliteServedHistory`; verify `ServedHistory.test.ts` against both (draft ignored, latest week wins, the week asked for and later ones left out)
- [ ] 2.2 Use them everywhere and remove `NoServedHistory`; verify `ReplaceMeal.test.ts` and `SearchReplacements.test.ts` (the four scenarios of "Served meals")
- [ ] 2.3 `SqliteServedHistory` in `buildServer`; verify `weekMenus.routes.test.ts` (current week confirmed, then a repeat-gap warning in the next week)
- [ ] 2.4 Glossary: **Served** ends when the meal leaves the confirmed menu; verify it matches spec "Served meals"

## 3. Events

- [ ] 3.1 `WeekMenuEvent` and `WeekMenu.deriveEventSince`; verify `WeekMenu.test.ts` (the scenarios of "Confirmation is published" and "Changes to a confirmed menu are published")
- [ ] 3.2 `ChangeOpenWeekMenu` publishes after saving; verify `ChangeOpenWeekMenu.test.ts` (menu already saved when the event arrives, nothing published when the change is rejected)
- [ ] 3.3 `InProcessEventBus`; verify `InProcessEventBus.test.ts` (handlers awaited, a failing one reported without stopping the others)
- [ ] 3.4 Bus in `buildServer`, failures sent to the server log; verify `weekMenus.routes.test.ts` (a subscriber receives both events, a failing one leaves the answer at 200)
- [ ] 3.5 Write `docs/adr/0010-events-in-process-without-an-outbox.md`, and in the context map replace the open point with the decision; verify both name row 8's reconciliation on start-up
- [ ] 3.6 Glossary: `ConfirmedMenuChanged` covers filling a slot and leaves pinning out; verify it matches the spec

## 4. Delete a meal

- [ ] 4.1 `ServedHistory.isServed`; verify `ServedHistory.test.ts` against both implementations
- [ ] 4.2 `FindMealUse`; verify `FindMealUse.test.ts` (the three scenarios of "Meals in use", and served wins over draft)
- [ ] 4.3 `MealRepository.remove`; verify `MealRepository.test.ts` against both implementations (its ingredient links go, the ingredients stay)
- [ ] 4.4 `MealUsage` port and `DeleteMeal`; verify `DeleteMeal.test.ts` (the three scenarios of "Delete a meal that is not in use")
- [ ] 4.5 Planning's `MealUsage` adapter and `DELETE /api/meals/:id` with its errors; verify `meals.routes.test.ts` (in a draft, in a confirmed menu, unused) and `architecture.test.ts`
- [ ] 4.6 Eliminar plato in Editar plato, with its dialog and both refusals; verify `MealForm.test.tsx`
- [ ] 4.7 Write `docs/adr/0011-catalog-asks-through-a-port-planning-implements.md`, note it in ADR 0006 and add the relationship to the context map; verify the ADR lists the options and why one won
- [ ] 4.8 Glossary: add **Meal in use** and **Delete** (Eliminar plato); verify they match the specs

## 5. Release

- [ ] 5.1 Roadmap: move the confirmed slots view from row 7 to row 10; verify only row 10 mentions it
- [ ] 5.2 Bump the version, tag `v0.7.0`, deploy, run the smoke test; verify on the deployed app that a confirmed menu shows Confirmado and a never-served meal can be deleted

## Workflow follow-up

- Run `code-review-and-quality` and `code-simplification` on the diff before calling the change done.
- Archive with `/openspec-archive-change` once ADRs 0010 and 0011 exist and the glossary matches the specs; add deleting to the Purpose of `docs/specs/catalog/meals/spec.md` and mark roadmap row 7 archived.
