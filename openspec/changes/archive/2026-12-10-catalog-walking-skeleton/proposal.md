# Proposal

## Why

Prove the whole path (phone → UI → API → domain → SQLite → container on the homeserver) with the thinnest real
feature before any core rules are built, so later changes only add behaviour. Chosen in
[interview-outcome.md#architecture](../../../docs/inputs/interview-outcome.md#architecture).

## What Changes

- **Catalog** context, first slice: add a meal with a name and a category; see the catalog in "Platos".
- Meal name is unique, compared ignoring case, accents and spaces (same rule as ingredient names; decision
  made here, glossary updated).
- Project skeleton: TypeScript, Fastify, React + Vite PWA manifest, SQLite, the four context folders (only
  Catalog filled), one Docker image published to ghcr.io by CI, a health endpoint.
- SQLite backup approach decided (§10 Q7).

## Capabilities

### New Capabilities

- `catalog/meals`: the closed list of meals: adding a meal and listing the catalog.

### Modified Capabilities

None (no specs exist yet).

## Bounded contexts and terms

- Touches **Catalog** only. Other contexts get empty module folders, no code.
- No new terms. Refines *Meal*: name uniqueness rule.

## Out of scope

- Ingredients, placement, announcement setting, active/deactivate, rename, delete, search and colour filter
  (→ `catalog-meal-details`).
- Seed import (→ `catalog-seed-import`).
- Two-column layout, "Editar plato" beyond name and category, the other tabs' screens.
- Homeserver wiring (Ansible role, NPM host, backup entry, Homepage tile): a follow-up in the homeserver repo,
  listed as the last task.

## Impact

- New: `package.json` dependencies, `src/`, `Dockerfile`, CI workflow, `docs/adr/0001`–`0003`.
- External: ghcr.io package; homeserver repo follow-up.

## Open questions

None blocking.
