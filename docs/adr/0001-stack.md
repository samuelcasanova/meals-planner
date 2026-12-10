# 0001: Stack

- Status: Accepted
- Date: 2026-12-10

## Context

A single-household app, run as one container on a homeserver. It is also a place to learn practices that carry over to work projects. The initial proposal is in [specs.md §7.2](../inputs/specs.md#72-stack).

## Decision

| Area | Chosen | Also considered | Why it won |
|---|---|---|---|
| Language and runtime | TypeScript on Node 26 | Python with FastAPI | One language from end to end, consistent with the owner's other services |
| Running the server | Node type stripping, no server build | Compiling with `tsc` to `dist/` | No extra build step or source maps. `tsc --noEmit` only type-checks |
| HTTP framework | Fastify 5 | Express, Hono | Chosen partly to learn it |
| Validation at the API | zod with `@fastify/type-provider-zod` | `fastify-type-provider-zod` (community) | Officially maintained |
| Web | React and Vite single-page app, served by the same container | Next.js | No need for server rendering, and a long-running scheduler fits it poorly |
| Routing | React Router, declarative mode | React Router data mode | Loaders and actions overlap with TanStack Query |
| Server state in the web | TanStack Query | None recorded | |
| Styling | CSS variables from the mockups and CSS Modules | A component library | The mockups define the look |
| Installability | Web manifest and icons | Adding a service worker | Not needed to install, and offline use is not a goal |
| Tests | Vitest, Testing Library, one read-only Playwright smoke test | None recorded | |
| Delivery | One Docker image on ghcr.io, published on `v*` tags | None recorded | Follows the owner's other repositories |

## Consequences

- Type stripping rules out enums and parameter properties, and imports carry the `.ts` extension. `tsconfig.json` makes the type-check fail on violations.
- `@fastify/type-provider-zod` lists `@fastify/swagger` as a peer dependency, so it is installed although unused.
- Libraries bundled into the web app are `devDependencies`, which keeps them out of the runtime image.
