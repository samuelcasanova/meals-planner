# Tasks

## 1. Seed draft

- [x] 1.1 Draft `seed/meals.json` from `docs/inputs/magnets.jpeg`: every magnet once, category by the less-healthy rule, guessed ingredients and the four uncoloured categories marked `review`; verify by counting entries against the photo
- [x] 1.2 Add *Initial import* to `docs/domain/glossary.md`; verify the term matches the spec

## 2. Import use case

- [x] 2.1 `ImportCatalog` rejects a catalog with meals or ingredients (`CatalogNotEmptyError`); `ImportCatalog.test.ts` "Catalog not empty"
- [x] 2.2 Rejects entries still marked for review, naming them all (`ImportEntryToReviewError`); test "Entry still marked for review"
- [x] 2.3 Imports meals as active with the default placement, creating each ingredient once by name key; test "Shared ingredient created once"
- [x] 2.4 Validates every entry before saving anything (repeated name, invalid category, empty name, ingredient twice); test "One invalid meal rejects the whole import" asserts empty repositories

## 3. Command

- [x] 3.1 `inTransaction` async helper, and `transaction()` joins an open transaction; `transaction.test.ts` covers commit, rollback on throw, and nesting
- [x] 3.2 `src/apps/cli/importCatalog.ts`: reads the file, parses JSON, checks the shape with zod, runs the import in `inTransaction`, prints counts; integration test with a temp file and a temp database, including rollback on a failing save
- [x] 3.3 Import `seed/meals.json` as it stands into a temp database; verify it is rejected listing the marked entries

## 4. Docs and release

- [x] 4.1 Amend ADR 0003's layout with `src/apps/cli/`; add the `docker cp` + import commands to the README
- [x] 4.2 Owner reviews `seed/meals.json` and removes every `review` mark; verify a local import into a temp database succeeds and prints the meal count
- [ ] 4.3 Bump to 0.4.0, tag `v0.4.0`, deploy, empty the deployed catalog (no backup: test data), copy the seed in and run the import; verify Platos lists every meal and the smoke test passes
