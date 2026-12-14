# Proposal

## Why

Planning needs a real catalog to generate from. The family's meals exist only as fridge magnets
([magnets.jpeg](../../../docs/inputs/magnets.jpeg)); typing ~70 of them in Platos is the slow path that
[interview-outcome.md#catalog](../../../docs/inputs/interview-outcome.md#catalog) chose to avoid.

## What Changes

- `seed/meals.json`: one entry per magnet with name, category and ingredients. Category comes from the stripe
  colours; a magnet with two colours takes the less healthy one (red over blue over green). Ingredients, and
  the category of the four magnets with no colour, are guesses marked for review.
- The owner reviews the file and removes each mark.
- A one-off command loads the reviewed file into an empty catalog, all or nothing. Every meal gets the default
  placement and is active. Ingredients with the same name are created once.
- The command refuses a file that still has review marks, so a guess can't slip in unreviewed.

**Context:** Catalog only. **New term:** *Initial import*.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `catalog/meals`: adds the *Initial import* requirement.

## Impact

- New `src/apps/cli/` entry point that runs in the deployed container. The seed file is not in the image: the
  owner copies it in when running the command.
- No new dependency. JSON rather than the YAML the interview named, to keep the production image lean.
- `platform/sqlite/transaction` joins an outer transaction, so the whole import is one commit.
- No API, screen or schema change.

## Out of scope

- Announcement settings (added later in the app, per the interview).
- Importing into a catalog that already has meals or ingredients, merging, or re-running the import.
- Placement other than the default; adjusting it is done in Editar plato afterwards.
