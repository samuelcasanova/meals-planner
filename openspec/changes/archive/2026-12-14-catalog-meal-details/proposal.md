# Proposal

## Why

Generation needs every meal's ingredients and placement, and the catalog needs upkeep before the seed import.
Builds on `catalog-ingredients`, which must be archived first.

## What Changes

- **Editar plato**, as in the mockup: rename, category, ingredients, placement, "Activo" switch. "Añadir plato"
  opens the same form.
- Ingredients are picked from the ingredient list. "Crear «X»" opens a modal that creates the ingredient and
  adds it to the meal, without leaving the form.
- Placement defaults: both mealtimes, every weekday, all year, gap 2. **Repeat gap becomes 1–8** (was 1–4).
- Platos: search by meal or ingredient name, colour filter, mealtimes as row subtitle, inactive rows dimmed
  and saying "Inactivo", active-count footer.
- Deactivate and reactivate a meal; delete an ingredient that no meal uses.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `catalog/meals`: add takes ingredients and placement; uniqueness on rename; inactive meals listed; new
  requirements for ingredients, placement, search, filter, deactivate/reactivate; the generic "Catalog
  survives restarts" is removed.
- `catalog/ingredients`: delete an unused ingredient.

## Bounded contexts and terms

- **Catalog** only. `Mealtime` enters the shared kernel, as the context map planned.
- Glossary: new **Reactivate** (Activar); **Repeat gap** becomes 1–8.

## Out of scope

- Delete a meal (→ `planning-confirm`, where "served" exists).
- Warning when a deactivation makes generation impossible (→ Planning).
- Announcement setting; two-column PC layout.

## Assumptions

- An ingredient created from the modal stays even if the meal is cancelled; it can then be deleted.

## Impact

- API: `GET`/`PUT /api/meals/:id`, deactivate/reactivate, `DELETE /api/ingredients/:id`, search and category
  on `GET /api/meals`.
- Migrations `0003`, `0004`; Editar plato route; ingredient picker.
- Docs: glossary, roadmap, ADR 0005.

## Open questions

None blocking.
