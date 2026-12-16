# Glossary

The single source of domain terms. Code, specs, tests and commits use the **Term**; the UI shows the
**UI label** (Spanish). Add a term here in the same change that introduces it.

## Catalog

| Term | UI label | Meaning |
|---|---|---|
| Catalog | Platos | The closed list of meals the menu is built from. |
| Meal | Plato | A dish that can fill a slot. Has a name, a category, ingredients, a placement, an optional announcement setting and an active flag. |
| Category | Tipo | Colour tag of a meal: `green` (Verde · saludable), `blue` (Azul · equilibrado), `red` (Rojo · poco saludable). Visual only: no rule depends on it. |
| Ingredient | Ingrediente | Something worth remembering to buy when its meal is in the menu. Not a recipe line: staples kept at home are left out. Entity in the closed ingredient list. |
| Placement | Dónde puede ir | Where the generator may put a meal: allowed mealtimes, allowed weekdays, season, repeat gap and whether the meal is fixed. |
| Fixed meal | Todas las semanas | A meal that goes in the same slot every week: its placement has one weekday, one mealtime and repeat gap 1. One fixed meal per slot. Unlike a pinned slot, which holds for one week only. |
| Season | Temporada | Months in which a meal may be generated. |
| Repeat gap | No repetir hasta pasadas N semanas | How many weeks after being served a meal may be generated again. |
| Announcement setting | Aviso | Optional per meal: kind (`defrost` Descongelar, `soak` Poner en remojo, `other` Otra cosa), lead time in hours before the slot, spoken text (default generated from kind, meal and day). |
| Active / inactive | Activo | Whether a meal may be chosen for a slot, by generation or as a replacement. |
| Deactivate | Desactivar | Makes a meal inactive. The meal stays in the catalog. |
| Reactivate | Activar | Makes an inactive meal active again. |
| Delete | Eliminar plato | Removes a meal from the catalog for good, active or inactive, only when it is not in use. Its ingredients stay in the ingredient list. Deactivating is the way to retire a meal that is in use. |
| Initial import | — | One-off load of a reviewed list of meals (name, category, ingredient names) into an empty catalog. |

## Planning

| Term | UI label | Meaning |
|---|---|---|
| Week | Semana | Monday to Sunday, identified by its Monday. |
| Current week / next week | Semana actual / Semana siguiente | The week containing today's date and the one after it. |
| Open week | — | The current or the next week. |
| Week menu | Menú semanal | The plan for one week, made of slots. Aggregate root. |
| Slot | — | One mealtime on one day of a week menu. Holds a meal, is empty or is unfilled. |
| Mealtime | Comida / Cena | `lunch` at 13:00 or `dinner` at 21:00. |
| Empty slot | Comemos fuera | A slot deliberately left without a meal (eating out). Set only by a person. |
| Fill slot | Poner plato | Choose a meal for one empty or unfilled slot, as generation would. |
| Draft | Borrador | Menu state before confirmation. Produces no shopping needs and no announcements. |
| Confirmed | Confirmado | Menu state after confirmation. Stays editable; every change propagates. There is no way back to draft. |
| Confirm | Confirmar menú | Move the draft of an open week, the current or the next, to confirmed, even with unfilled slots. Changes no slot. Not undoable, and rejected on a menu already confirmed. |
| Unfilled slot | Sin opciones | A slot generation found no meal for. |
| Pinned | Fijado | A slot that generation must leave as it is. |
| Generate | Generar otro menú | Choose meals for the slots of the next week's menu, by the generation rules. Once the week has a menu, it can be generated again only while it is a draft. |
| Generation rules | — | The rules that decide which meals may fill a slot. Hardcoded. |
| Score | — | What ranks the meals allowed for a slot: the highest wins. |
| Replace | Cambiar por otro / Elegir plato | Put a replacement in any slot of an open week's menu, whether it holds a meal, is empty or is unfilled. A pinned slot stays pinned. The label is Elegir plato when the slot has no meal. |
| Replacement | — | An active meal that is not already in the week's menu. It may break a generation rule, and the slot then shows a rule warning. |
| Suggestion | — | One of up to 5 replacements offered for a slot: those that break no rule first, then those of the category of the meal in the slot, then those served longest ago (never served counts longest); ties in random order. Each shows a reason or its rule warnings. |
| Move | Mover a… | Swap what two slots of an open week's menu hold, pins included, where one of them holds a meal. The other may hold a meal, be empty or be unfilled. |
| Destination | — | A slot another slot's meal can be moved to, listed with the meal it holds and the rule warnings the move would cause for both meals. |
| Rule warning | — | A generation rule (mealtime, weekday, season or repeat gap) that the meal in a slot breaks, however it got there. Follows the meal's current placement, so a later edit in Catalog can add or clear it. Shown, never blocking; an inactive meal has none. The only blocking rule is a meal twice in the same week. |
| Served | Hace N semanas | A meal is served in a week while that week's confirmed menu holds it. It stops being served when it leaves that menu, and is served again if put back. A draft serves nothing. When served in several weeks, the latest counts. Eating it is not tracked. |
| Meal in use | — | A meal that is served in any week, past or open, or that the draft of an open week holds. Planning answers; Catalog refuses to delete such a meal and says which of the two it is, served first. The draft of a week that has passed does not count. |

## Shopping

| Term | UI label | Meaning |
|---|---|---|
| Shopping list | Lista de la compra | The pending ingredient needs, each ingredient once, with the meals that need it. One list for the whole app. |
| Ingredient need | — | An ingredient required by a meal in a slot, dated today or later, of a confirmed menu. Recorded when the menu is confirmed or changed, once per meal and week. Pending until the list is cleared, or until the meal leaves the menu. Later edits to the meal in Catalog never change it, but it is always shown with current names, and not at all once its ingredient is deleted. |
| Week needs | — | The ingredient needs recorded for one week, meal by meal. A meal is recorded once, and its ingredients never change after that. Aggregate root. |
| Copy | Copiar | Copies one ingredient's name, to paste into Microsoft To Do (which cannot import a list from a phone), and marks that ingredient as copied in that browser until it leaves the list. |
| Clear list | Vaciar lista | Marks every pending need, of every week, as cleared. A cleared meal stays cleared for that week, even if it moves, or leaves the menu and is put back. Not undoable. |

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
| `ConfirmedMenuChanged` | Planning | A confirmed menu holds a different meal in some slot: replace, move, fill, or empty a slot that held a meal. Pinning, unpinning and emptying an unfilled slot change no meal and publish nothing. Carries the week and its 14 slots. |
