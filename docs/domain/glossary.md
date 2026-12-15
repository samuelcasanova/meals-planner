# Glossary

The single source of domain terms. Code, specs, tests and commits use the **Term**; the UI shows the
**UI label** (Spanish). Add a term here in the same change that introduces it.

## Catalog

| Term | UI label | Meaning |
|---|---|---|
| Catalog | Platos | The closed list of meals the menu is built from. |
| Meal | Plato | A dish that can fill a slot. Has a name unique in the catalog (compared ignoring case, accents and repeated/edge spaces), a category, ingredients, a placement, an optional announcement setting and an active flag. |
| Category | Tipo | Colour tag of a meal: `green` (Verde · saludable), `blue` (Azul · equilibrado), `red` (Rojo · poco saludable). Visual only: no rule depends on it. |
| Ingredient | Ingrediente | Something worth remembering to buy when its meal is in the menu. Not a recipe line: staples kept at home are left out. Entity in the closed ingredient list: its name is unique, compared ignoring case, accents and repeated/edge spaces. A meal never lists the same ingredient twice. |
| Placement | Dónde puede ir | Where the generator may put a meal: allowed mealtimes, allowed weekdays, season and repeat gap. |
| Season | Temporada | Months in which a meal may be generated. Empty means all year. Checked against the slot's date. |
| Repeat gap | No repetir hasta pasadas N semanas | N in 1–8 (default 2). A meal served in week W may be generated again from week W+N. Gap 1 allows it every week. |
| Announcement setting | Aviso | Optional per meal: kind (`defrost` Descongelar, `soak` Poner en remojo, `other` Otra cosa), lead time in hours before the slot, spoken text (default generated from kind, meal and day). |
| Active / inactive | Activo | Inactive meals are never generated or suggested but stay in history and in menus that already hold them. |
| Deactivate | Desactivar | What deleting a meal becomes once it has been served. A meal never served can be deleted. |
| Reactivate | Activar | Makes an inactive meal active again. Deactivating and reactivating change nothing but the active flag: name, category, ingredients and placement stay. |
| Initial import | — | One-off, all-or-nothing load of a reviewed list of meals (name, category, ingredient names) into an empty catalog. Meals arrive active with the default placement; equal ingredient names become one ingredient. Entries still marked for review are rejected. |

## Planning

| Term | UI label | Meaning |
|---|---|---|
| Week | Semana | Monday to Sunday, identified by its Monday. |
| Current week / next week | Semana actual / Semana siguiente | The week containing today's date (server's local date) and the one after it. |
| Open week | — | The current or the next week. A week menu of an earlier week is read-only. |
| Week menu | Menú semanal | The plan for one week: 14 slots. At most one per week. Aggregate root. |
| Slot | — | One mealtime on one day of a week menu. Holds a meal, is empty or is unfilled. |
| Mealtime | Comida / Cena | `lunch` at 13:00 or `dinner` at 21:00. |
| Empty slot | Comemos fuera | A slot deliberately left without a meal (eating out). Set only by a person, who can empty a slot holding a meal or an unfilled one; generation leaves it as it is. Emptying a pinned slot unpins it. |
| Fill slot | Poner plato | Choose a meal for one empty or unfilled slot as generation would, leaving every other slot unchanged. Rejected when no meal fits (the slot stays as it was) or when the slot already holds a meal. |
| Draft | Borrador | Menu state before confirmation. Produces no shopping needs and no announcements. |
| Confirmed | Confirmado | Menu state after confirmation. Stays editable; every change propagates. There is no way back to draft. |
| Unfilled slot | Sin opciones | A slot generation found no meal for. Unlike an empty slot, generation tries it again. |
| Pinned | Fijado | A slot that generation must leave as it is. |
| Generate | Generar otro menú | Choose a meal for every slot of the next week's menu that is neither pinned nor empty, obeying the generation rules. Never relaxes a rule: a slot no meal fits is left unfilled. Result is a draft. |
| Generation rules | — | Placement of each meal (mealtimes, weekdays, season, repeat gap), active meals only, no meal twice in a week. Hardcoded. |
| Score | — | What ranks the meals allowed for a slot: weeks since last served (at most 8; never served counts as 8) plus a random amount from 0 up to but not including 3. The highest wins. |
| Replace | Cambiar por otro | Put another meal in a slot. |
| Suggestion | — | One of 5 replacement candidates not already in the week, same category first, then longest since served, each with a reason or warning. |
| Move | Mover a… | Swap the meals (and pinned flags) of two slots. |
| Rule warning | — | A generation rule broken by a manual edit. Shown, never blocking. The only blocking rule is a meal twice in the same week. |
| Undo | Deshacer | Reverts the last replace or move (one level). |
| Served | Hace N semanas | A meal is served in a week when it is in that week's confirmed menu. Eating it is not tracked. |

## Shopping

| Term | UI label | Meaning |
|---|---|---|
| Shopping list | Lista de la compra | The pending ingredient needs, each ingredient once, with the meals that need it. One list for the whole app. |
| Ingredient need | — | An ingredient required by a meal in a slot of a confirmed menu, recorded when the menu is confirmed or changed. An ingredient already pending is not added again. Later edits to the meal in Catalog never change it. Pending until the list is cleared. |
| Copy | Copiar | Copies one ingredient's name, to paste into Microsoft To Do (which cannot import a list from a phone). |
| Clear list | Vaciar lista | Marks every pending need as cleared. Afterwards only new needs appear. |

## Announcements

| Term | UI label | Meaning |
|---|---|---|
| Announcement | Aviso | A spoken reminder for one slot of a confirmed menu whose meal has an announcement setting. Due at slot time minus lead time. Not stored in advance: derived from the confirmed menus and the meal's current setting whenever it is needed. |
| Announcement worker | — | Runs every minute, finds the announcements due in that minute and not yet delivered, and sends them to the speaker. Best effort: if it did not run at the due minute, the announcement is simply lost. |
| Announcement delivery | — | Record of one attempt for one slot: `sent` or `failed`. Stops the same announcement being made twice. No retry. |
| Test | Probar / Probar en el altavoz | Plays a text on the speaker now, outside any schedule. |
| Speaker | Altavoz del salón | The kitchen speaker reached through Home Assistant. The app never addresses it directly. |

## Domain events

| Event | Published by | Meaning |
|---|---|---|
| `MenuConfirmed` | Planning | A week menu moved from draft to confirmed. Carries the week and its slots. |
| `ConfirmedMenuChanged` | Planning | A confirmed menu changed (replace, move, empty slot). Carries the week and its full slots. |
