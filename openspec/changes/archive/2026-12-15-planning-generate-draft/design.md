# Design

## Context

- Requirements: [week-menu](specs/planning/week-menu/spec.md), [menu-generation](specs/planning/menu-generation/spec.md).
- Planning is empty (`.gitkeep` only). The shared kernel has `MealId`, `IngredientId`, `Mealtime`. `Weekday` lives
  in Catalog's domain, which Planning's domain may not import (`src/architecture.test.ts`).
- Catalog publishes `MealView` (`catalog/application/MealView.ts`) through `ListMeals`. It already carries everything
  generation needs: `active`, `placement`.
- `platform/sqlite/migrate.ts` already keys migrations by context, so Planning gets its own `0001`.
- The Dockerfile sets no `TZ`, so the server's local date is UTC today.
- Mockup "Menú semanal" (unpacked from `docs/inputs/meals.html`): week label "Semana siguiente · 9 – 15 de noviembre",
  Generar dialog, "Borrador." banner, one card per day with Comida/Cena rows, a tapped row opens a panel.

## Goals / Non-Goals

**Goals:** `WeekMenu` reaches the shape that rows 6 and 7 extend (status, pinned, empty, unfilled) without a
migration. Generation stays simple enough to explain in three sentences.

**Non-Goals:** finding a full menu whenever one exists (decision 1); optimistic locking (one planner, last write wins);
the Cambiar/Mover modes of the panel.

## Domain model (Planning)

- **Shared kernel** gains `Weekday` (moved from Catalog), `WeekId` (the Monday, `YYYY-MM-DD`; `containing(date)`,
  `next()`, `days()`) and `SlotRef` (date + mealtime; week derived from the date).
- **WeekMenu** (aggregate root, immutable like `Meal`): `week`, `status` (`draft` only for now), 14 slots,
  each a `SlotRef` plus one of `meal` (`mealId`, `pinned`), `empty` or `unfilled`. Only `meal` carries `pinned`, so a
  pinned slot without a meal can't be built.
  - Empty and unfilled are separate states because regenerating must retry one and respect the other.
  - `WeekMenu.generate(week, assignment)`, `menu.regenerate(assignment)`, `pin`, `unpin`, `empty`, `fill`. Each takes
    meals already chosen by `MenuGenerator` and returns a new `WeekMenu`. Past tense is kept for domain events.
  - Invariants: exactly the 14 slots of its week; no meal twice (`MealTwiceInWeekError`); pinning needs a
    meal (`SlotHasNoMealError`); `fill` needs a slot without one (`SlotHasMealError`); `regenerate` leaves pinned
    and empty slots alone, and every other slot missing from the assignment becomes unfilled.
- **OpenWeeks** (VO) from a `Clock` port (`today(): string`): `current`, `next`, `isOpen(week)`.
  Use cases raise `WeekNotOpenError` / `WeekNotNextError` before touching the aggregate: the rule depends on the
  clock, not on the menu's state.
- **PlannableMeal** (VO): `id`, `active`, mealtimes, weekdays, season, repeat gap. Read through the `MealCatalog`
  port.
- **ServedHistory** port: `lastServedBefore(week): Promise<Map<MealId, WeekId>>`. This change wires
  `NoServedHistory` (always empty); `planning-confirm` replaces it with a query on confirmed menus.
- **MenuGenerator** (domain service): `choose(slots, meals, taken, served, random)` → `Map<SlotRef, MealId>`, without
  the slots no meal fits. Used by Generate (every slot neither pinned nor empty) and Fill (one slot, where a missing
  entry becomes `NoMealFitsError`).
- **WeekMenuRepository**: `save` (insert or update by week), `findByWeek`.
- No domain events: nothing consumes generation; `MenuConfirmed` comes with confirm.

## Decisions

1. **Generator = one sequential pass, highest score wins, slots with fewest candidates first.**
   - Candidates are counted once, before the pass. Each slot then takes its best-scoring candidate not yet in the week.
   - Score = `min(weeks since last served, 8) + random() * 3`; never served counts as 8. The cap is the longest repeat
     gap. Because the random part stays below 3, a meal unserved 3 or more weeks longer always wins, up to the cap.
   - Considered: exact matching (Kuhn's algorithm), which always finds a full menu when one exists. Rejected as too
     complex: with enough meals a gap is rare, and an unfilled slot is useful information, not an error.
   - Considered: a weighted random draw. Rejected: a long-unserved meal would only be likelier, never certain.
   - Cost accepted: the pass can leave a slot unfilled although a full menu exists. Generating again, or Poner plato,
     may fix it.
2. **Planning reads meals through its own port, adapted from Catalog's application layer** (anti-corruption layer).
   - `planning/infrastructure/CatalogMealCatalog` calls `ListMeals` and maps `MealView` to `PlannableMeal` and to the
     display fields (name, category). Only infrastructure knows Catalog. **ADR 0006.**
   - Considered: SQL on `meals` from Planning, which breaks "no context reads another's tables".
   - Names and categories are joined at read time, so renames show everywhere.
3. **Storage: `week_menus (week PK, status)` and `week_menu_slots (week, date, mealtime, meal_id NULL, pinned,
   empty)`**, both `STRICT`, migration `planning/0001`. No meal and not `empty` means unfilled.
   - Slots are rows, not JSON: `planning-confirm` and Announcements will query slots by date range.
   - A unique index on `(week, meal_id)` is the safety net for "no meal twice" (SQLite allows many `NULL`s in it).
   - **No foreign key to `meals`**: it would tie Planning's schema to Catalog's tables. **ADR 0006.**
4. **Weekday, WeekId and SlotRef in the shared kernel.** Allowed values are listed once, and both contexts compare
   weekdays. Considered: Planning mapping strings itself, which copies the weekday list.
5. **Clock and random are injected** into `buildServer` (`clock`, `random` options; defaults `SystemClock`,
   `Math.random`) so route tests fix dates and results.
6. **Time zone: `ENV TZ=Europe/Madrid` in the Dockerfile.** Node honours `TZ` on every platform
   ([CLI docs, `TZ`](https://nodejs.org/api/cli.html#tz)). Without it, Monday 00:30 local is still Sunday in UTC,
   so the app would show last week as the current one.
7. **API**, action style like `/api/meals/:id/deactivate`:
   - `GET /api/week-menus/open` → `{ current, next }`, each `{ week, menu | null }`; a slot is
     `{ date, mealtime, state: 'meal' | 'empty' | 'unfilled', pinned, meal: { id, name, category } | null }`.
   - `POST /api/week-menus/:week/generate`.
   - `POST /api/week-menus/:week/slots/:date/:mealtime/pin|unpin|empty|fill`.
   - Errors: 404 `week-menu-not-found`; 409 `week-not-open`, `week-not-next`, `slot-has-no-meal`,
     `slot-has-meal`; 422 `no-meal-fits`, only from `fill`. `generate` returns the menu even with unfilled slots.
8. **Web** (`src/apps/web/planning/`), following the mockup:
   - `/menu` becomes the start page; the nav reads Menú · Platos.
   - "Semana actual" / "Semana siguiente" toggle, current week first. The date range uses
     [`Intl.DateTimeFormat`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat)
     `es-ES`.
   - The next week offers Generar otro menú, with a `<dialog>` that says "Se cambian todos los platos menos los fijados
     y los «Comemos fuera»". The first generation skips the dialog.
   - "Borrador." banner, without Confirmar.
   - An unfilled slot's row says "Sin opciones", and a notice above the days says "N huecos sin opciones. Añade
     platos o amplía dónde pueden ir."
   - Tapping a row opens a `<dialog>` panel with Fijar/Quitar fijado and Comemos fuera/Poner plato. "fijado" is shown as
     text next to the icon, not by the icon alone.
   - A week with no menu says "Todavía no hay menú".

## Risks / Trade-offs

- [`planning-confirm` adds deleting a never-served meal, which may still sit in a draft, and no foreign key stops it]
  → That change decides: refuse, or leave the slot unfilled.
- [A menu with unfilled slots could be confirmed] → `planning-confirm` decides whether that is allowed.
- [Scores are equal for every meal until menus can be confirmed] → Expected; tests cover scores with a fake history.
- [Two phones generating at once] → Last write wins; one planner in practice.

## Migration Plan

- `planning/0001` runs at start-up next to Catalog's. Release `v0.5.0` through the tag workflow.
- Rollback: `v0.4.0` ignores the new tables.

## ADRs to write

- `0006-week-menu-and-catalog-integration.md`: decisions 2–4 (aggregate per week with its slots, the Planning port over
  Catalog's application layer, no foreign keys across contexts, shared-kernel additions).
