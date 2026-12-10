# 0003: Bounded contexts and module layout

- Status: Accepted
- Date: 2026-12-10

## Context

The app has one core area with real rules (planning the week) and several supporting ones. The contexts and how they integrate are in the [context map](../domain/context-map.md).

## Decision

### Four contexts as modules of one process

Catalog, Planning, Shopping and Announcements. Separate services were not weighed for an app of this size.

### Folders show the contexts

```
src/contexts/<context>/{domain,application,infrastructure}
src/contexts/shared-kernel/
src/platform/                 technical code shared by contexts, no domain
src/apps/server/              HTTP routes and composition root
src/apps/web/<context>/       screens, plus web/shared/
src/apps/contracts/           HTTP API schemas used by server and web
```

- Contexts as top-level modules, over `src/server`, `src/web` and `src/shared`: the boundaries are visible in the tree.
- Web screens under `apps/web/<context>/`, over a `web/` folder inside each context's infrastructure: screens often use several contexts, and browser and Node code keep separate configurations.
- The domain imports only its own context's domain and the shared kernel. A context uses another only through its `application` folder. `src/architecture.test.ts` enforces both, instead of an extra lint tool.

### `Meal` is its own aggregate

- Considered: one `Catalog` aggregate holding all meals, which could guard unique names itself.
- Why: it would be one large aggregate locked by every edit, for a rule a database index enforces cheaply.
- Name uniqueness is therefore owned by `MealRepository.save`, which rejects a name held by another meal. In SQLite a unique index enforces it, races included. A separate check in the `AddMeal` use case was dropped in review: it duplicated the rule and no test could tell it apart from the repository's.

## Consequences

- Use cases return plain views such as `MealView`, not aggregates.
- A rule of uniqueness across aggregates belongs to the repository contract and its shared contract tests, which every implementation must pass.
- The architecture test does not cover `src/apps/`, so the web layout is kept by convention (`CLAUDE.md`).
