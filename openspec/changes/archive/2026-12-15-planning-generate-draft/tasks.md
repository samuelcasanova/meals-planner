# Tasks

Each group ends with something that works end to end, except group 1, which is the domain the API needs.

## 1. Weeks and the generator (domain)

- [x] 1.1 Move `Weekday` to the shared kernel and update Catalog and contracts imports; verify the full test suite and `architecture.test.ts` pass
- [x] 1.2 `WeekId` and `SlotRef` in the shared kernel; verify `WeekId.test.ts` (non-Monday rejected, `containing` on a Sunday, `next`, `days` across a month and year end)
- [x] 1.3 `Clock` port and `OpenWeeks`; verify `OpenWeeks.test.ts` (Sunday 20 Dec 2026 → 14 and 21 Dec; earlier week not open)
- [x] 1.4 `PlannableMeal` and `MenuGenerator` with the placement rules, active only, no meal twice; verify `MenuGenerator.test.ts` (mealtime/weekday, inactive, season per slot date across 28 Dec–3 Jan, taken meals excluded)
- [x] 1.5 Sequential pass: fewest candidates first, highest random score wins, slots without candidates left out; verify `MenuGenerator.test.ts` (Friday-only "Merluza" kept for Friday, no meal for Friday dinner leaves 13 chosen, 7 dinners with 2 meals leaves 5 out, different random sequences give different menus)
- [x] 1.6 `WeekMenu.generate` with its invariants; verify `WeekMenu.test.ts` (14 slots of its week, draft, meal twice rejected, slots missing from the assignment are unfilled)
- [x] 1.7 Glossary: add **Open week**, **Unfilled slot** (Sin opciones) and **Score**; **Slot** has three states; **Generate** leaves a slot unfilled instead of failing; verify they match both specs

## 2. Generate the next week (API)

- [x] 2.1 Migration `planning/0001` and `SqliteWeekMenuRepository` / `InMemoryWeekMenuRepository`; verify shared contract tests (first save, save again, empty and unfilled slots round-trip, unique `(week, meal_id)` refuses a duplicate)
- [x] 2.2 `MealCatalog` port and `CatalogMealCatalog` adapter over `ListMeals`; verify adapter test (placement and active mapped, inactive meals included)
- [x] 2.3 `GenerateWeekMenu` with `WeekNotNextError`; verify `GenerateWeekMenu.test.ts` (creates draft, current week rejected, menu saved with its unfilled slots)
- [x] 2.4 `GetOpenWeekMenus` joining current meal names and categories; verify `GetOpenWeekMenus.test.ts` (renamed and deactivated meal shown)
- [x] 2.5 `GET /api/week-menus/open`, `POST /api/week-menus/:week/generate`; `clock` and `random` options on `buildServer`; planning migration in `main.ts` and `buildTestServer`; verify `weekMenus.routes.test.ts` via `inject` (409 `week-not-next`, 200 with an unfilled slot)
- [x] 2.6 `ENV TZ=Europe/Madrid` in the Dockerfile; verify `docker build` and `docker run --rm <image> node -e "console.log(new Date().toString())"` shows CET
- [x] 2.7 Context map: shared kernel lists `Weekday`, Catalog → Planning row names the `MealCatalog` port; verify it matches design decisions 2 and 4

## 3. Menú semanal screen

- [x] 3.1 `weekMenusApi.ts`, `/menu` route as start page, nav Menú · Platos; verify `App` test (unknown path lands on Menú)
- [x] 3.2 `MenuSemanal` with week toggle, date range, day cards, Comida/Cena rows (name, category label), "Todavía no hay menú", "Borrador." banner; verify `MenuSemanal.test.tsx`
- [x] 3.3 Generar otro menú on the next week with confirmation dialog (skipped on first generation), "Sin opciones" rows and the missing-meals notice; verify `MenuSemanal.test.tsx` (button absent on current week, notice counts the unfilled slots)

## 4. Pin and regenerate

- [x] 4.1 `WeekMenu.pin` / `unpin` / `regenerate`; verify `WeekMenu.test.ts` (pin keeps meal, `regenerate` keeps pinned slots, unfilled slot cannot be pinned)
- [x] 4.2 `PinSlot` / `UnpinSlot` with `WeekNotOpenError` and `WeekMenuNotFoundError`; `GenerateWeekMenu` regenerates around pinned slots; verify use case tests (pinned meal not reused, unfilled slot tried again, past week rejected, no menu rejected, current week allowed)
- [x] 4.3 `POST …/slots/:date/:mealtime/pin|unpin` (404/409); verify `weekMenus.routes.test.ts`
- [x] 4.4 Slot panel `<dialog>` with Fijar / Quitar fijado and "fijado" marker on the row; verify `MenuSemanal.test.tsx`

## 5. Comemos fuera and Poner plato

- [x] 5.1 `WeekMenu.empty` / `fill`, pin rejected on an empty slot; verify `WeekMenu.test.ts` (emptying unpins, emptying an unfilled slot, filling a slot with a meal rejected)
- [x] 5.2 `EmptySlot` / `FillSlot` (one-slot generation); regeneration leaves empty slots; verify use case tests (fill obeys rules and skips meals in the week, an unfilled slot can be filled, `NoMealFitsError` leaves the slot as it was)
- [x] 5.3 `POST …/empty|fill` (409 `slot-has-meal`, 422 `no-meal-fits`); verify `weekMenus.routes.test.ts`
- [x] 5.4 Comemos fuera / Poner plato in the panel, "Comemos fuera" on the row, message when nothing fits; verify `MenuSemanal.test.tsx`
- [x] 5.5 Glossary: add **Fill slot** (Poner plato), **Empty slot** label becomes "Comemos fuera"; verify they match specs "Fill a slot" and "Empty a slot"

## 6. Served history: repeat gap and score

- [x] 6.1 `ServedHistory` port used by `MenuGenerator`; verify `MenuGenerator.test.ts` with a fake history (gap 2 served this week excluded, gap 1 allowed)
- [x] 6.2 Weeks since last served in the score, capped at 8; verify `MenuGenerator.test.ts` (6 weeks beats 3 whatever the random part, 8 and 20 weeks score the same, never served counts as 8)
- [x] 6.3 Wire `NoServedHistory` into `GenerateWeekMenu` and `FillSlot`; verify both use case tests with a fake history and `weekMenus.routes.test.ts` still passing

## 7. Decisions and release

- [x] 7.1 Write `docs/adr/0006-week-menu-and-catalog-integration.md`; verify it lists options and why one won for design decisions 2–4
- [x] 7.2 Tag `v0.5.0`, deploy, run the smoke test; verify generating next week on the deployed app gives a draft with 14 slots

## Workflow follow-up

- Run `code-review-and-quality` and `code-simplification` on the diff before calling the change done.
- Archive with `/openspec-archive-change` once ADR 0006 exists and the glossary and context map match the specs; mark roadmap row 5 archived.
