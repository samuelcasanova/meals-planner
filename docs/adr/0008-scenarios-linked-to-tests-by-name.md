# 0008: Scenarios are linked to tests by name

- Status: Accepted
- Date: 2026-12-15

## Context

Scenarios and tests matched only by similar wording, so a scenario could lose its test, or never get one, unnoticed. Design: [link-scenarios-to-tests](../../openspec/changes/archive/2026-12-15-link-scenarios-to-tests/design.md).

## Decision

- Considered: executable Gherkin (Cucumber or similar). Rejected: every step needs glue code, OpenSpec writes Markdown rather than `.feature` files, and nobody reads scenarios apart from the code.
- Considered: a scenario id in spec and test. Rejected: it survives rewording but adds a code that tells a reader nothing.
- Chosen: the test that proves a scenario has the scenario's exact name, as its title or as the label of an `it.each` row. `src/scenarios.test.ts` fails when a scenario in `docs/specs/<context>/` has no test named after it in the `domain` or `application` folder of `src/contexts/<context>/`, or when two scenarios of a context share a name.
- Only domain and application tests count. API and screen tests prove other things.

## Consequences

- Renaming a scenario means renaming its test; the check points it out.
- Not detected: a scenario whose behaviour changes but keeps its name, and a skipped test. Review covers them.
- A new bounded context is checked as soon as it has a folder in `docs/specs/`.
