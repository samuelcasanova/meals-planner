# Design

## Context

Several scenarios are proved by a row of an `it.each` table, not by a test of their own (`AddMeal.test.ts`,
`EditMeal.test.ts`, `ImportCatalog.test.ts`). Names repeat between the two Catalog specs. No domain model changes.

## Goals / Non-Goals

**Goals:** find every scenario without a test, from the name alone, on each `npm test`.

**Non-Goals:** proving that the test does what the scenario says; that stays a review question.

## Decisions

### Specs in `docs/specs`, with a symlink from `openspec/specs`
- **Leave them in `openspec/`:** no symlink, but what the system does stays apart from the rest of its documentation.
- **Move the files at archive time:** OpenSpec compares each change with its own folder, so it would lose the base.
- **Symlink (chosen):** OpenSpec's folder isn't configurable; listing, validating and archiving through the link work
  in 2.3.0. Dropping OpenSpec later leaves the documentation whole.
- **ADR:** yes (0007).

### Match by name, not Gherkin
- **Cucumber or a Vitest equivalent:** executable scenarios, but every step needs glue code, OpenSpec writes Markdown
  rather than `.feature` files, and nobody here reads scenarios without reading code.
- **A scenario id in both places:** survives rewording, but adds a code to maintain that says nothing to a reader.
- **Exact name (chosen):** no dependency, and the test report reads like the spec. The cost is that renaming a
  scenario means renaming its test, which the check points out.
- **ADR:** yes (0008).

### Look for the name as a quoted string in the context's test files
- **`vitest list --json`:** exact titles, but starts Vitest a second time from inside a test.
- **Reading the source (chosen):** same approach as `src/architecture.ts`. It also covers `it.each`, whose rows carry
  the scenario name as their label.
- `docs/specs/<context>/**` is matched with `src/contexts/<context>/{domain,application}/**/*.test.ts` only. A web or API test doesn't
  count: scenarios are domain behaviour, so the proof belongs in the domain or application layer.

### Names are unique per context
Without this, one test would satisfy two scenarios. The check reports duplicates as errors.

### Scenario edits go straight into the main specs
OpenSpec rejects a delta that drops or renames a scenario. Removing and re-adding the whole requirement would get
round it, but would record a behaviour change that didn't happen. The three renames and two removals are wording only:
- `catalog/ingredients`: "Spaces tidied" → "Spaces tidied in an ingredient name"; "Same name in another spelling" →
  "Same ingredient name in another spelling".
- `planning/menu-generation`: "Current week" → "Current week cannot be generated".
- `catalog/meals`: "Meal added" and "Empty catalog" removed.

### Only main specs are checked, not active changes
Checking a change in progress would keep the suite red from its proposal to its last task. Its scenarios are checked
when archiving merges them, so the suite runs after archiving and before that commit.

## Risks / Trade-offs

- [An OpenSpec update stops following the symlink] → `openspec list --specs` would come back empty; check it after each
  upgrade.
- [Git on Windows checks the symlink out as a text file] → not a concern here; matters if a team copies this.
- [A skipped test still counts as the proof] → not detected; review covers it.
- [A quoted string elsewhere in a test file equals a scenario name] → unlikely with names of several words.
- [A scenario changes but keeps its name, and the test stays as it was] → not detected; review covers it.
- [Scenario names make terse test titles] → a config rule asks for names that make sense on their own.
