# How we work in this repo

This project combines two tools, each with one job:

- **OpenSpec decides WHAT to build.** It owns proposals, design and tasks under `openspec/`, and the specs in `docs/specs/`.
- **Addy Osmani's skills decide HOW to build it.** They live in `.claude/skills/`.

Never create a second spec or task list outside `openspec/changes/`.

## Workflow

1. **Requirements:** use the `interview-me` skill. Read `docs/inputs/` first and only ask about gaps and contradictions. Include questions on the domain: its key terms, its rules (invariants), the events that matter, and where one part of the business ends and another begins.
2. **Spec:** run `/openspec-propose` for one small change at a time.
3. **Build:** run `/openspec-apply-change`. For each task, follow `incremental-implementation` and `test-driven-development` (failing test first), then commit per `git-workflow-and-versioning`.
4. **Problems:** use `debugging-and-error-recovery` when something fails, and `source-driven-development` before choosing a framework or library approach.
5. **Review:** run `code-review-and-quality` and `code-simplification` on the diff before calling a change done.
6. **Close:** write the ADRs flagged in `design.md` (`documentation-and-adrs`), then run `/openspec-archive-change`.

For anything that goes through OpenSpec, use it rather than Claude Code's built-in plan mode.

## Domain-Driven Design

**Strategic design**
- **Ubiquitous language:** `docs/domain/glossary.md` is the single source of domain terms. Specs, code, tests and commit messages use these terms. Add a new term to the glossary in the same change that introduces it.
- **Bounded contexts:** they are listed in `docs/domain/context-map.md`, with how each one integrates with the others (shared kernel, customer/supplier, anti-corruption layer). OpenSpec spec folders follow the bounded contexts.
- **Context boundaries:** a context never reaches into another context's internals. Integration goes through explicit interfaces or domain events.
- **Web app:** screens and their code live in `src/apps/web/<context>/`, with cross-context pieces in `src/apps/web/shared/`. A screen that uses several contexts belongs to the one the user is working in.

**Tactical design**
- **Aggregates:** they guard their invariants. Change state only through the aggregate root, and keep aggregates small.
- **Value objects:** prefer them to primitives for domain concepts (money, email, IDs, quantities).
  - Allowed values are listed once, in the domain; API contracts import that list and the database doesn't copy it.
- **Domain events:** use them for things the business cares about having happened, named in the past tense.
- **Repositories:** one per aggregate root. Their interfaces live in the domain layer and their implementations in infrastructure.
  - `save` inserts or updates by id, in every implementation; a method that only inserts is called `add`.
  - Shared contract tests run against every implementation and cover both the first save and saving again.
  - Uniqueness checks never count the aggregate being saved.
  - `save` raises no business errors; business rules are checked before calling it. A database constraint may stay as a safety net.
- **The domain layer:** it has no framework, database or UI dependencies, and its tests run without any of them.

**Keep it proportional.** Use the tactical patterns where the domain has real rules. Plain CRUD areas stay simple. Boundary decisions (contexts, aggregates) get an ADR.

## Code conventions

- **Error classes:** the name of every class that extends `Error` ends in `Error` (`InvalidCategoryError`).
- **Factory methods:** a static method that builds an object from raw values is called `from` (`Category.from(raw)`), not `of`.

## Writing for me: only what is new

Write every plan, proposal, design and progress update the same way:
- **Don't repeat my input.** I know what I wrote or said, and I know what's in `docs/inputs/`. Don't restate it; link to it (`file#section`) when you need to point at it.
- **Write only what is new to me:** decisions you made, assumptions, open questions, risks, alternatives you rejected, and where you depart from my input.
- **Put questions first.** If something blocks progress, start with it.
- **Keep it short:** bullet points, one line each where possible. If a plan runs past about a screen, split the work into smaller changes.

The one exception is OpenSpec's `specs/` files. They restate requirements formally on purpose, because they become the source of truth once a change is archived.

## Conventions

- **Specs:** they live in `docs/specs/`. `openspec/specs` is a symlink to it because OpenSpec's folder isn't configurable; never replace it with a real folder ([ADR 0007](docs/adr/0007-specs-live-in-docs.md)).
- **Scenarios and tests:** the test that proves a scenario has the scenario's exact name and sits in the domain or application tests of its context. Scenario names are unique within a context. `src/scenarios.test.ts` fails otherwise ([ADR 0008](docs/adr/0008-scenarios-linked-to-tests-by-name.md)).
- **OpenSpec CLI:** it is installed locally, so always run it as `npx openspec ...`, never as bare `openspec`.
- **ADRs:** they go in `docs/adr/NNNN-short-title.md`. Write one for every decision that outlives a single change.
- **Inputs:** `docs/inputs/` holds earlier specs and mockups. Treat them as reference, not as the source of truth.
- **Practices for work:** when a practice proves itself or fails here, record it in `docs/practices-for-work.md`.
