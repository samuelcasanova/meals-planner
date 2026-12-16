# shopping/shopping-list Specification

## Purpose

What to buy for the confirmed menus: which ingredient needs they create, how the shopping list follows later changes to
those menus, and how it is cleared.

## Requirements

### Requirement: Needs of a confirmed menu
When a menu is confirmed or a confirmed menu changes, the system SHALL record a pending need for each ingredient of
every meal in a slot dated today or later, unless that meal's needs were already recorded for that week.

#### Scenario: Confirmed menu fills the shopping list
- **GIVEN** "Lentejas" needs "Chorizo" and "Zanahoria", and the shopping list is empty
- **WHEN** the next week's menu is confirmed with "Lentejas" on Monday lunch
- **THEN** the shopping list has "Chorizo" and "Zanahoria", both for "Lentejas"

#### Scenario: Day gone by creates no needs
- **GIVEN** today is Thursday, and the current week's draft has "Lentejas" on Monday lunch and "Tortilla" on Thursday lunch
- **WHEN** that menu is confirmed
- **THEN** the shopping list has the ingredients of "Tortilla" and none of "Lentejas"

#### Scenario: Meal moved from a day gone by to a coming day
- **GIVEN** today is Thursday, and "Lentejas" created no needs because it was on Monday lunch when the menu was confirmed
- **WHEN** "Lentejas" is moved to Saturday lunch
- **THEN** the shopping list has the ingredients of "Lentejas"

### Requirement: Shopping list
The shopping list SHALL show each ingredient with a pending need once, in alphabetical order ignoring case and accents,
with the meals that need it, each named once.

#### Scenario: Ingredient needed by two meals listed once
- **GIVEN** "Lentejas" and "Tortilla" both need "Cebolla", and the confirmed menu of the next week holds both
- **WHEN** the shopping list is read
- **THEN** "Cebolla" is listed once, for "Lentejas" and "Tortilla"

#### Scenario: Meal of two weeks named once
- **GIVEN** the confirmed menus of the current and the next week both hold "Lentejas" on coming days
- **WHEN** the shopping list is read
- **THEN** "Chorizo" is listed once, and names "Lentejas" once

#### Scenario: Shopping list in alphabetical order
- **GIVEN** there are pending needs of "Zanahoria", "aceite" and "Ñora"
- **WHEN** the shopping list is read
- **THEN** they are listed as "aceite", "Ñora", "Zanahoria"

### Requirement: Pending needs follow the confirmed menu
When a meal leaves a confirmed menu, the system SHALL drop its pending needs for that week. No other change to the
menu, and no day going by, SHALL drop a pending need.

#### Scenario: Meal replaced before clearing
- **GIVEN** a confirmed menu holds "Lentejas" and the needs of "Lentejas" are pending
- **WHEN** "Lentejas" is replaced with "Tortilla"
- **THEN** the shopping list has the ingredients of "Tortilla" and no longer names "Lentejas"

#### Scenario: Shared ingredient still needed
- **GIVEN** "Lentejas" and "Tortilla" both need "Cebolla", and a confirmed menu holds both
- **WHEN** the slot of "Lentejas" is emptied
- **THEN** "Cebolla" is still listed, for "Tortilla" only

#### Scenario: Pending need outlives its day
- **GIVEN** today is Thursday, and the needs of "Lentejas", on Monday lunch of the confirmed current week, are pending
- **WHEN** another slot of that menu is replaced
- **THEN** the ingredients of "Lentejas" are still listed

### Requirement: Clear the shopping list
The system SHALL clear every pending need at once, of every week. The needs of a meal, once cleared for a week, SHALL
stay cleared for that week, even when the meal moves, or leaves the menu and is put back.

#### Scenario: Only new needs after clearing
- **GIVEN** the list was cleared with "Cebolla" on it for "Lentejas", and "Tortilla" needs "Cebolla" and "Huevos"
- **WHEN** another meal of that confirmed menu is replaced with "Tortilla"
- **THEN** the shopping list has only "Cebolla" and "Huevos", both for "Tortilla"

#### Scenario: Cleared meal put back in the same week
- **GIVEN** the needs of "Lentejas" were cleared, and "Lentejas" was then replaced in that confirmed menu
- **WHEN** "Lentejas" is put back in the same week
- **THEN** the shopping list has no ingredient for "Lentejas"

#### Scenario: Cleared meal needed again in another week
- **GIVEN** the needs of "Lentejas" were cleared for the current week
- **WHEN** the next week's menu is confirmed with "Lentejas"
- **THEN** the shopping list has the ingredients of "Lentejas"

### Requirement: Catalog changes after recording
A change to a meal's ingredients SHALL NOT change the needs already recorded for it. The shopping list SHALL use the
current names of meals and ingredients, and SHALL leave out an ingredient deleted from the ingredient list.

#### Scenario: Meal edited after confirming
- **GIVEN** the needs of "Lentejas" are pending, and "Lentejas" was then edited to swap "Chorizo" for "Morcilla"
- **WHEN** another slot of that confirmed menu is replaced
- **THEN** the shopping list still has "Chorizo" for "Lentejas", and not "Morcilla"

#### Scenario: Renamed ingredient on the shopping list
- **GIVEN** "Chorizo" is on the shopping list
- **WHEN** it is renamed to "Chorizo fresco"
- **THEN** the shopping list has "Chorizo fresco" in its place

#### Scenario: Deleted ingredient leaves the shopping list
- **GIVEN** "Chorizo" is on the shopping list and no meal lists it any more
- **WHEN** "Chorizo" is deleted from the ingredient list
- **THEN** the shopping list no longer has "Chorizo"

### Requirement: Missed menu changes are recovered
When the app starts, the system SHALL bring the needs of the open weeks up to date with their confirmed menus, as if
each had just changed.

#### Scenario: Missed confirmation recovered
- **GIVEN** the next week's menu was confirmed with "Lentejas" but its needs were never recorded
- **WHEN** the app starts
- **THEN** the shopping list has the ingredients of "Lentejas"

#### Scenario: Nothing missed changes nothing
- **GIVEN** the next week's menu is confirmed and its needs were cleared
- **WHEN** the app starts
- **THEN** the shopping list is empty

#### Scenario: Draft of an open week creates no needs
- **GIVEN** the next week's menu is a draft that holds "Lentejas"
- **WHEN** the app starts
- **THEN** the shopping list is empty
