# Design

## Context

- Greenfield repo; `package.json` only holds the OpenSpec CLI. Requirements: [spec](specs/catalog/meals/spec.md).
  Direction agreed in [interview-outcome.md#technical-direction](../../../docs/inputs/interview-outcome.md#technical-direction-to-verify-against-official-docs-in-the-skeletons-design).
- Homeserver conventions observed: image `ghcr.io/samuelcasanova/<repo>:<semver>`, `read_only: true`, `user: node`,
  data under `/srv/homeserver/appdata/<svc>` mounted at `/data`, `TZ: Europe/Madrid`. Sibling repo
  `ai-task-automation` publishes on `v*` tags with `node:26.x-slim` and `docker/metadata-action` semver tags.
- Backrest's `b2-daily` plan stops containers around its 2 AM run (homeserver `service-added-checklist` §5).
- Versions checked on 2026-12-07 (npm registry `latest`): Node 26.14 LTS, fastify 5.12, zod 4.6, react 19.3,
  vite 8.4, react-router 8.5, @tanstack/react-query 5.108, vitest 5.1, @playwright/test 1.65, typescript 7.0.

## Goals / Non-Goals

**Goals:** every layer and the delivery pipeline exist and are exercised by one feature; the layout makes
the context and layer rules hard to break by accident.

**Non-Goals:** empty modules for Planning, Shopping, Announcements beyond their folders; an event bus (no
consumer yet); offline support; OpenAPI docs; authentication.

## Domain model (Catalog)

- **Meal** — aggregate root, entity. Fields: `MealId` (UUID, shared kernel), `MealName`, `Category`,
  `active` (true on creation). Created through `Meal.add(...)`; no setters.
- **MealName** — value object: tidies spaces, rejects empty, exposes `key` (lower-case, accents removed via
  Unicode NFD, spaces collapsed) used for equality and ordering.
- **Category** — value object over `green | blue | red`; the Spanish label is UI-only.
- **Name uniqueness** spans aggregates, so the Meal aggregate cannot guard it. The `AddMeal` application
  service checks `MealRepository.existsWithNameKey(key)` before saving; `save` itself raises no business errors.
  A `UNIQUE` index on `name_key` is only a safety net for two additions at the same moment, and maps to the
  same domain error. Alternative rejected: a "Catalog" aggregate holding all meals —
  one big aggregate locking every edit, for a rule the index enforces cheaply. **ADR (aggregate boundary).**
- **MealRepository** — interface in `catalog/domain`, `SqliteMealRepository` in `catalog/infrastructure`,
  `InMemoryMealRepository` in tests.
- No domain event yet (`MealAdded` has no consumer; add it when Planning needs one).
- Domain errors: `MealNameRequiredError`, `InvalidCategoryError`, `MealNameAlreadyInCatalogError`; the HTTP adapter maps
  them to 400/400/409.

## Decisions

1. **Code layout: contexts as modules, Codely-style.** `src/contexts/<context>/{domain,application,infrastructure}`,
   `src/contexts/shared-kernel/`, `src/platform/` (technical plumbing shared by
   the contexts, e.g. `platform/sqlite`; no domain code), `src/apps/server/` (Fastify, composition root), `src/apps/web/` (React, one folder per context plus `shared/`),
   `src/apps/contracts/` (zod schemas of the HTTP API, shared by server and web). Departs from the agreed
   `src/server|web|shared`: it shows context boundaries in the tree and matches the owner's Codely example.
   Rules: domain imports nothing outside its context's domain and the shared kernel; contexts import other
   contexts only through their published `application` API; checked by an architecture test (Vitest test that
   scans imports), not by an extra lint tool. **ADR (bounded contexts and layout).**
2. **Run server TypeScript directly with Node type stripping**, no server build. Stable since v24.12/v25.2
   ([docs](https://nodejs.org/api/typescript.html#type-stripping)). Constraints: `.ts` extensions in imports,
   `import type`, no enums or parameter properties — enforced by tsconfig `erasableSyntaxOnly`,
   `verbatimModuleSyntax`, `rewriteRelativeImportExtensions`, `module: nodenext` (the docs' recommended set);
   `tsc --noEmit` type-checks in CI. Alternative: `tsc` emit to `dist/` — an extra build step and source maps
   for no gain.
3. **Fastify 5 + official `@fastify/type-provider-zod`**, built-in pino logger (`logger: true`), routes under
   `/api`, tested with `app.inject()` ([type providers](https://fastify.dev/docs/latest/Reference/Type-Providers/#zod),
   [testing](https://fastify.dev/docs/latest/Guides/Testing/#testing-with-http-injection)). Chosen over the community
   `fastify-type-provider-zod` for being the officially maintained one; both list `@fastify/swagger` as a peer
   dependency, so npm installs it although it is unused.
   Endpoints: `GET /api/meals`, `POST /api/meals`, `GET /api/health` (returns the version).
4. **SQLite through built-in `node:sqlite`** (`Database` class, stability 1.2 release candidate in Node 26,
   [docs](https://nodejs.org/api/sqlite.html#class-database)) instead of `better-sqlite3` named in
   [specs.md §7.2](../../../docs/inputs/specs.md#72-stack): no native addon to compile in the image, no extra
   dependency. Risk of API change is contained in `infrastructure/` and the Node version is pinned in the
   Dockerfile. WAL mode via `PRAGMA journal_mode=WAL`. Transactions via `exec('BEGIN')`/`COMMIT` in a small
   helper (no built-in helper). Migrations: plain SQL per context (`catalog/infrastructure/migrations/0001-*.sql`)
   applied at start-up, recorded in a `schema_migrations(context, version)` table. **ADR (persistence).**
5. **Backup: container in Backrest's stop list**, not `VACUUM INTO` (resolves §10 Q7). The nightly job
   already stops containers; a stopped DB file is consistent with no app code. `VACUUM INTO` gives a
   consistent snapshot of a live DB ([sqlite.org](https://www.sqlite.org/lang_vacuum.html#vacuuminto)) but
   adds a scheduled job and a second file to back up. The server closes the DB on `SIGTERM` so `docker stop`
   checkpoints the WAL. Part of the persistence ADR.
6. **Web: React 19 + Vite 8 SPA**, React Router 8 *declarative* mode imported from `react-router` — the
   docs' choice for "as simply as possible" ([modes](https://reactrouter.com/start/modes#decision-advice));
   data mode adds loaders/actions that overlap TanStack Query. TanStack Query for server state with
   `invalidateQueries` after a mutation ([quick start](https://tanstack.com/query/latest/docs/framework/react/quick-start)).
   Vite `server.proxy` sends `/api` to Fastify in development
   ([docs](https://vite.dev/config/server-options#server-proxy)). In production Fastify serves the built files
   with `@fastify/static` and answers unknown non-`/api` GETs with `index.html` from `setNotFoundHandler`
   (README documents the 404 hook; the SPA fallback built on it is our inference — covered by a test).
7. **PWA: manifest + 192/512 icons, `display: standalone`, no service worker** — not needed for installability
   ([MDN](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable#installability));
   HTTPS comes from NPM.
8. **Styling:** CSS variables from the mockup tokens in one `tokens.css`, CSS Modules per component.
9. **Tests:** Vitest `projects` — `node` for contexts and server, `jsdom` for web
   ([projects](https://vitest.dev/guide/projects#configuration)); one Playwright smoke test with
   `baseURL` from `BASE_URL`, **read-only** (health + Platos renders) so it never writes to the real catalog.
10. **Delivery:** multi-stage Dockerfile — build stage runs `vite build`; runtime `node:26.15-slim` with
    production `node_modules`, `src/`, and the built web; `USER node`; works with `read_only: true` and a
    `/data` volume. Config by env: `PORT` (3000), `DATABASE_PATH` (`/data/meals.db`). GitHub Actions on `v*`
    tags: type-check, test, build, push to ghcr.io (mirrors `ai-task-automation`).

ADRs to write: **0001 stack** (decisions 2, 3, 6–9, including "Fastify to learn it"), **0002 persistence and
backup** (4, 5), **0003 bounded contexts and module layout** (context map + decision 1 + Meal aggregate
boundary).

## Risks / Trade-offs

- [`node:sqlite` is a release candidate; `DatabaseSync` was already renamed] → only infrastructure touches it;
  repository integration tests catch API drift on Node upgrades.
- [Type stripping forbids parameter properties, common in DDD class examples] → write fields explicitly;
  `erasableSyntaxOnly` fails the type-check if one slips in.
- [TypeScript 7 (native compiler) is new] → only used for `--noEmit` type-checking; if an option above is
  unsupported, pin TypeScript 5.9 and note it in ADR 0001. UNVERIFIED until install.
- [`@fastify/type-provider-zod` version and zod import path (`zod` vs `zod/v4`) not yet checked on its own
  README] → verify at install in task 1.x.
- [SPA fallback via `setNotFoundHandler` is inferred, not documented] → HTTP test asserts `/platos` returns
  `index.html` and `/api/unknown` returns JSON 404.
- [Accent-insensitive key from NFD may differ from Spanish collation for edge cases (ñ → n)] → acceptable:
  "Ñoquis" and "Noquis" being the same name is desired.

## Migration Plan

First release `v0.1.0`; homeserver follow-up pins it. Rollback: remove the service from the homeserver
compose (no prior version, no data to migrate).
