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
src/apps/cli/                 one-off commands, composition roots like apps/server
src/apps/contracts/           HTTP API schemas used by server and web
```

- Contexts as top-level modules, over `src/server`, `src/web` and `src/shared`: the boundaries are visible in the tree.
- Web screens under `apps/web/<context>/`, over a `web/` folder inside each context's infrastructure: screens often use several contexts, and browser and Node code keep separate configurations.
- The domain imports only its own context's domain and the shared kernel. A context uses another only through its `application` folder. `src/architecture.test.ts` enforces both, instead of an extra lint tool.

### `Meal` is its own aggregate

- Considered: one `Catalog` aggregate holding all meals, which could guard unique names itself.
- Why: it would be one large aggregate locked by every edit, for a rule a database index enforces cheaply.
- Name uniqueness is therefore checked by the `AddMeal` use case before saving. `MealRepository.save` only inserts or updates by id and raises no business errors: the rule is business logic, not storage. A unique index on the name key stays as a safety net for two additions at the same moment.
- Moving the check into `save` was tried in review and reverted, because it hid a business rule in the data layer.

## Consequences

- Use cases return plain views such as `MealView`, not aggregates.
- When a second use case needs the rule (renaming a meal), it moves to a domain service both use cases call, and the check must ignore the meal's own name.
- The architecture test does not cover `src/apps/`, so the web layout is kept by convention (`CLAUDE.md`).
