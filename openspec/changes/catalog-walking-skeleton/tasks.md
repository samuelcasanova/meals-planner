# Tasks

## 1. Scaffolding

- [x] 1.1 Set `package.json` (ESM, `engines.node >=26`, scripts `dev`, `test`, `typecheck`, `build`, `start`) and tsconfig per design §2; verify `npm run typecheck` and `npm test` pass on an empty suite
- [x] 1.2 Create the folder layout (design §1) with Vitest `projects` node/jsdom; verify a placeholder test runs in each project
- [x] 1.3 Add the architecture test (domain imports only its own domain and the shared kernel); verify it fails on a deliberately forbidden import, then passes once removed

## 2. Catalog domain

- [x] 2.1 `MealName` value object (tidy spaces, required, `key` ignoring case/accents/spaces); verify `MealName.test.ts`
- [x] 2.2 `Category` value object (`green|blue|red`); verify `Category.test.ts` rejects `yellow`
- [x] 2.3 `Meal` aggregate with `Meal.add` (active on creation) and `MealRepository` interface; verify `Meal.test.ts`
- [x] 2.4 Add the meal-name uniqueness rule to the *Meal* row of `docs/domain/glossary.md`; verify it matches spec "Meal name is unique in the catalog"

## 3. Catalog application

- [x] 3.1 `AddMeal` with `InMemoryMealRepository`; verify `AddMeal.test.ts` covers added, duplicate in other spelling, accents ignored, empty name, unknown category
- [x] 3.2 `ListMeals` ordered by name key; verify `ListMeals.test.ts` covers alphabetical order and empty catalog

## 4. Catalog persistence

- [ ] 4.1 `node:sqlite` connection (WAL, transaction helper, close) and per-context migration runner; verify `migrations.test.ts` applies once and is idempotent on a temp file
- [ ] 4.2 `SqliteMealRepository` + migration `0001` with `UNIQUE(name_key)`; verify one repository contract test suite passes for both in-memory and SQLite, including reopen-after-close (spec "Catalog survives restarts") and index backstop mapped to `MealNameAlreadyInCatalogError`

## 5. HTTP API

- [ ] 5.1 Fastify app factory with zod type provider, pino, `GET /api/health`, shared contracts in `src/apps/contracts`; verify `health.test.ts` via `inject`
- [ ] 5.2 `POST /api/meals` and `GET /api/meals` mapping domain errors to 400/409; verify `meals.routes.test.ts` via `inject`
- [ ] 5.3 Static serving of the built web with SPA fallback and graceful `SIGTERM` (close app and DB); verify `/platos` → `index.html`, `/api/unknown` → JSON 404 in `static.test.ts`

## 6. Web

- [ ] 6.1 Vite + React shell, `tokens.css` from the mockup, React Router with the Platos route, TanStack Query, dev proxy to `/api`; verify `npm run dev` shows the empty Platos state
- [ ] 6.2 Platos list (name, colour dot + Spanish label, empty state); verify `Platos.test.tsx` with a mocked API
- [ ] 6.3 "Añadir plato" form (name, tipo) refreshing the list and showing the duplicate/required errors in Spanish; verify `AddMealForm.test.tsx`
- [ ] 6.4 Web manifest and 192/512 icons; verify Chrome DevTools "Application → Manifest" shows it installable on the local build

## 7. Delivery

- [ ] 7.1 Multi-stage Dockerfile; verify `docker run --read-only -v <tmp>:/data` serves Platos, and a meal added survives `docker restart`
- [ ] 7.2 GitHub Actions publish workflow on `v*` tags (typecheck, test, build, push to ghcr.io); verify with `act` or the first tag run
- [ ] 7.3 Read-only Playwright smoke test (`BASE_URL`, health + Platos renders); verify it passes against the local container
- [ ] 7.4 README: run locally, env vars, release by tag; verify the commands run as written

## 8. Decisions

- [ ] 8.1 Write ADRs flagged in design.md: `docs/adr/0001-stack.md`, `0002-persistence-and-backup.md`, `0003-bounded-contexts-and-module-layout.md`; verify each lists options and why one won
- [ ] 8.2 Check `docs/domain/context-map.md` against the implemented layout; verify it links ADR 0003 and nothing in it contradicts the code

## 9. Integration

- [ ] 9.1 Tag `v0.1.0`, deploy through the homeserver follow-up below, run the smoke test against the deployed URL; verify it passes from a phone on the VPN too

## Workflow follow-up

- Homeserver repo (its own change): compose pinning `v0.1.0`, appdata dir in the storage role, Backrest stop/start hooks for `b2-daily`, NPM proxy host, Homepage tile, Uptime Kuma HTTP check (Retries 5 / 60 s), README Step — per its `service-added-checklist`.
- Run `code-review-and-quality` and `code-simplification` on the diff before calling the change done.
- Archive with `/openspec-archive-change` once ADRs exist and glossary/context map match the specs.
