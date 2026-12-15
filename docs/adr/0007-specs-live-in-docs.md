# 0007: Main specs live in docs/specs

- Status: Accepted
- Date: 2026-12-15

## Context

OpenSpec keeps the main specs in `openspec/specs`, and its folder names are fixed (2.3.0 has no setting for them). The rest of the lasting documentation (glossary, context map, ADRs) is in `docs/`.

## Decision

- Considered: leave the specs in `openspec/`. Rejected: what the system does ends up apart from the documentation that explains it, and goes with the tool if the tool is dropped.
- Considered: move the files at archive time. Rejected: OpenSpec compares each change with its own folder, so it would lose its base.
- Chosen: the specs are real files in `docs/specs/`, and `openspec/specs` is a symlink to it. `openspec list --specs`, `validate` and `archive` work through the link.
- `openspec/` holds only work in progress (changes and config), and the archive stays as history.

## Consequences

- After upgrading OpenSpec, check that `openspec list --specs` still lists the specs.
- A checkout that turns the symlink into a text file (Git on Windows) breaks OpenSpec, not the documentation.
