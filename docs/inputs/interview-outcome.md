# Interview outcome (2026-12-07)

Decisions from the requirements interview on [specs.md](specs.md). Only what the interview settled or
changed; where it departs from specs.md this file wins. Terms: [glossary](../domain/glossary.md).

## Usage

- One planner (the owner), once a week, usually Friday: generate → adjust → confirm → copy ingredients.
  The app is not opened again until next week, so announcements must run unattended.
- No roles, no login (resolves §10 Q5). "Admin" is not a domain term.

## Planning

- Keep draft → confirmed and pinned (§10 Q2). **No reopening:** a confirmed menu stays editable and every
  change propagates to shopping and announcements.
- One menu per week. Current and next week are editable; past weeks are read-only. Only the next week can be
  generated.
- Manual edits (replace, move) **only warn** when they break a generation rule. The one blocking rule is the
  same meal twice in a week.
- **Category is visual only**: no green/red limits, no warnings (resolves §10 Q1). Suggestions still rank
  same category first (assumption confirmed).
- New: **empty slot** ("Sin plato"), set only by a person; generation leaves it alone.
- Served = in a confirmed menu. Repeat gap N: served in week W, eligible again from week W+N (gap 1 =
  every week). History kept indefinitely (resolves §10 Q8).
- A meal with no season is available all year; season is checked against the slot's date (resolves §10 Q9).

## Shopping (replaces §4 shopping list and §5.3)

- One app-wide **staging list** of pending ingredient needs from confirmed menus, not a per-menu checklist.
- **Copiar** per ingredient (To Do cannot import a list from a phone) → paste into Microsoft To Do by hand →
  **Vaciar lista**.
- After a clear only new needs appear (a later edit to the weekend shows only its new ingredients, even if one
  was bought before). An ingredient already pending is not added again. Removing a meal drops its pending
  needs; cleared needs stay cleared.
- Editing a meal's ingredients in Platos never changes the list.
- Dropped from v1: extras ("Otras cosas"), ticking. Microsoft To Do sync stays deferred (§9).

## Ingredients

- An ingredient is what to remember to buy for a meal, not a recipe line; staples are simply not listed.
- Value object, no identity: names equal ignoring case, accents and spaces; no duplicates in a meal;
  autocomplete from known names when editing. "Editar plato" hint becomes "Solo lo que hay que acordarse de
  comprar".
- Kept as a value object even with the future To Do link (decided 2026-12-10). Each ingredient will go to one
  of ~7 To Do lists (6 sections of one supermarket, 1 for another). That **destination** belongs to Shopping,
  as an entity keyed by the ingredient's normalized name, not to Catalog. Renaming an ingredient then means
  choosing its destination again, which is accepted.
- **No destinations in the MVP**: no grouping by destination, no per-ingredient setting. Both arrive with the
  Microsoft To Do integration.

## Announcements

- Due time = slot time minus a per-meal **lead time in hours**. Slot times: comida **13:00**, cena **21:00**
  (resolves §10 Q3–Q4; replaces "always the evening before" and 14:00/14:30).
- Default spoken text uses the right day word for the lead time ("de mañana" / "de hoy").
- **No stored schedule:** a worker checks every minute which confirmed slots are due and not yet delivered,
  reading the meal's current setting. Editing a meal's announcement needs no update.
- **Best effort:** no grace window, no retry, no Uptime Kuma push in v1. If the worker didn't run at the due
  minute, the announcement is lost. A delivery is recorded as sent or failed only to avoid announcing twice.
- Only "Probar" remains. Dropped: "Silenciar hoy", "Saltar este", the per-announcement toggle, prep time.

## Catalog

- Rename applies everywhere, history included. A meal ever served cannot be deleted, only deactivated;
  deactivation leaves it in menus that already hold it.
- Initial data (resolves §10 Q6): owner sends a photo of the fridge meal magnets → draft `seed/meals.yaml`
  (names from the photo; category and ingredients guessed and flagged; other fields default) → owner reviews
  → one-off import into an empty catalog. Announcement settings are added later in the app.

## Architecture

- Four bounded contexts as modules in one process: Catalog, Planning, Shopping, Announcements
  ([context map](../domain/context-map.md)).
- Walking skeleton through Catalog, deployed to the homeserver.
- SQLite backup strategy (§10 Q7) is decided in the skeleton's design.

## Technical direction (to verify against official docs in the skeleton's design)

- Backend: **Fastify** (chosen over Express and Hono partly to learn it), zod for validation, pino logs.
- TypeScript throughout; one package with `src/server`, `src/web`, `src/shared` (zod schemas shared by API
  and UI).
- UI: React + Vite, TanStack Query, React Router, plain CSS with variables from the mockups + CSS Modules,
  no component library.
- PWA: manifest and icons only, **no service worker**.
- Tests: Vitest, Testing Library, one Playwright smoke test of the deployed skeleton.
- The UI holds no domain rules; it shows the warnings the API returns.
