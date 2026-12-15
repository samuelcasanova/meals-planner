# Proposal

## Why

Scenarios and tests match only by similar wording, so a scenario can lose its test, or never get one, unnoticed.
The glossary also repeats rules the specs own, and one copy already contradicts them: *Deactivate* says a meal never
served can be deleted, which no spec allows yet.

## What Changes

- The specs move to `docs/specs/`, next to the glossary, context map and ADRs. `openspec/` keeps the changes and the
  config, and reaches the specs through a symlink.
- The test that proves a scenario has the scenario's exact name.
- `npm test` fails when a scenario in the main specs has no test, or when two scenarios of one context share a name.
- Three scenarios are renamed: two names used in both Catalog specs, and "Current week", which says nothing as a test
  name.
- Two generic scenarios leave the meals spec: "Meal added" and "Empty catalog".
- Glossary entries whose rules are in a main spec keep only the meaning of the word.

**Contexts:** Catalog and Planning. No new terms.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None: no behaviour changes, so there is no spec delta (`skip_specs`). The scenario edits go straight into the main specs.

## Impact

- Test titles in `src/contexts/`, plus one new check beside `src/architecture.ts`.
- `CLAUDE.md`, `openspec/config.yaml` and the glossary.
- No change in application behaviour and no new dependency.

## Out of scope

- Removing tests that repeat one rule in several layers.
- Glossary entries for what isn't built yet (Suggestion, Shopping, Announcements): they are the only record of those
  decisions, so the change that specifies each one trims it.
