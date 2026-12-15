# Tasks

## 1. Specs in docs

- [x] 1.1 Move the specs to `docs/specs`, symlink `openspec/specs` to it and update `CLAUDE.md` and `openspec/config.yaml` (`openspec list --specs` lists all four and `openspec validate --all` passes)

## 2. The check, on Catalog

- [x] 2.1 Add `src/scenarios.ts`: scenarios without a test and repeated names, from spec and test sources (`src/scenarios.test.ts`, including an `it.each` label)
- [x] 2.2 Edit the Catalog scenarios listed in the design, name the Catalog tests after their scenarios and write any test found missing (`src/scenarios.test.ts` run on Catalog)

## 3. Planning

- [x] 3.1 Rename the Planning scenario listed in the design, name the Planning tests after their scenarios, write any test found missing, and run the check on every context (`src/scenarios.test.ts`)

## 4. Rules and documentation

- [x] 4.1 Add the naming rule to `CLAUDE.md`, and to `openspec/config.yaml` for specs (unique, clear on their own), apply (test named after its scenario) and archive (run `npm test` before committing) (`openspec instructions specs` shows it)
- [x] 4.2 Trim the glossary entries whose rules are in a main spec, after checking each rule is there, and correct *Deactivate* (no number or rule left that a main spec also states)
- [x] 4.3 Write ADR 0007 on the specs folder and ADR 0008 on linking scenarios to tests by name (both files exist and are linked from `CLAUDE.md`)
