# planning/menu-editing Specification

## Purpose

Changing the meals of an open week's menu by hand: replacing the meal of a slot and moving meals between
slots. A person may break a generation rule; the menu then shows a rule warning.

## Requirements

### Requirement: Replace the meal of a slot
The system SHALL let a person put a replacement in any slot of an open week's menu, whether the slot holds a meal, is
empty or is unfilled. A replacement is an active meal that is not already in that week's menu. Breaking a generation
rule SHALL NOT prevent it. The slot SHALL stay pinned if it was pinned, and unpinned otherwise.

#### Scenario: Replaced slot stays pinned
- **GIVEN** the next week's Monday lunch holds "Lentejas" and is pinned
- **WHEN** it is replaced with "Tortilla"
- **THEN** Monday lunch holds "Tortilla" and is pinned
- **AND** "Lentejas" is no longer in that week's menu

#### Scenario: Unfilled slot given a chosen meal
- **GIVEN** the next week's Friday dinner is unfilled
- **WHEN** it is replaced with "Tortilla"
- **THEN** Friday dinner holds "Tortilla" and is not pinned

#### Scenario: Replacement that breaks a rule is accepted
- **GIVEN** "Paella" allows only `lunch`
- **WHEN** the next week's Monday dinner is replaced with "Paella"
- **THEN** Monday dinner holds "Paella"

#### Scenario: Meal already in the week cannot be a replacement
- **GIVEN** the next week's Thursday dinner holds "Pizza casera"
- **WHEN** its Monday lunch is replaced with "Pizza casera"
- **THEN** the change is rejected because the meal is already in that week's menu

#### Scenario: Meal cannot replace itself
- **GIVEN** the next week's Monday lunch holds "Lentejas"
- **WHEN** it is replaced with "Lentejas"
- **THEN** the change is rejected because the meal is already in that week's menu

#### Scenario: Inactive meal cannot be a replacement
- **GIVEN** "Fabada" is inactive
- **WHEN** the next week's Monday lunch is replaced with "Fabada"
- **THEN** the change is rejected because the meal is inactive

### Requirement: Suggestions for a slot
The system SHALL offer up to 5 suggestions for a slot of an open week's menu, chosen among its replacements in this
order: first those that break no generation rule in that slot, then those of the same category as the meal in the slot,
then those served longest ago, a meal never served counting as the longest. Ties SHALL be in random order. A slot
without a meal has no category to match.

#### Scenario: Same category before longest unserved
- **GIVEN** the next week's Monday lunch holds the `green` meal "Lentejas"
- **AND** the `green` meal "Garbanzos" was last served 3 weeks before and the `red` meal "Pizza casera" 6 weeks before
- **AND** both fit Monday lunch
- **WHEN** suggestions are asked for Monday lunch
- **THEN** "Garbanzos" comes before "Pizza casera"

#### Scenario: Longest unserved first within a category
- **GIVEN** "Garbanzos" was last served 3 weeks before, "Judías" 6 weeks before and "Guisantes" was never served
- **AND** all three have the category of the meal in Monday lunch and fit that slot
- **WHEN** suggestions are asked for Monday lunch
- **THEN** they come in the order "Guisantes", "Judías", "Garbanzos"

#### Scenario: Rule-breaking meals only fill the places left
- **GIVEN** only 3 replacements fit Friday dinner, none of the category of the meal in it
- **AND** 4 replacements of that category allow only `lunch`
- **WHEN** suggestions are asked for Friday dinner
- **THEN** the first 3 are the meals that fit
- **AND** the last 2 are meals that allow only `lunch`, each with a rule warning

#### Scenario: Meals in the week and inactive meals never suggested
- **GIVEN** "Pizza casera" is in the next week's menu and "Fabada" is inactive
- **WHEN** suggestions are asked for any slot of that week
- **THEN** neither "Pizza casera" nor "Fabada" is suggested

### Requirement: Search replacements
The system SHALL let a person search all the replacements for a slot with the catalog's meal search. The results SHALL
be in alphabetical order, each with its rule warnings.

#### Scenario: Replacement found beyond the suggestions
- **GIVEN** "Paella" allows only `lunch` and is not among the suggestions for Friday dinner
- **WHEN** replacements for Friday dinner are searched with "paella"
- **THEN** "Paella" is found, with a rule warning for its mealtime

#### Scenario: Search leaves out meals in the week
- **GIVEN** "Lentejas" is in the next week's menu and "Lentejas con arroz" is not
- **WHEN** replacements for a slot of that week are searched with "lentejas"
- **THEN** only "Lentejas con arroz" is found

### Requirement: Move a meal
The system SHALL let a person move the meal of a slot to another slot of the same week's menu, for an open week. The two
slots SHALL swap what they hold, pins included; a destination without a meal leaves the first slot empty or unfilled, as
the destination was. Breaking a generation rule SHALL NOT prevent it.

#### Scenario: Two meals swapped with their pins
- **GIVEN** the next week's Monday lunch holds "Lentejas" and is pinned, and Thursday dinner holds "Tortilla", not pinned
- **WHEN** the meal in Monday lunch is moved to Thursday dinner
- **THEN** Thursday dinner holds "Lentejas" and is pinned
- **AND** Monday lunch holds "Tortilla" and is not pinned

#### Scenario: Eating out moved to another day
- **GIVEN** the next week's Thursday dinner holds "Tortilla" and Saturday dinner is empty
- **WHEN** the meal in Thursday dinner is moved to Saturday dinner
- **THEN** Saturday dinner holds "Tortilla"
- **AND** Thursday dinner is empty

#### Scenario: Slot without a meal cannot be moved
- **GIVEN** the next week's Saturday dinner is empty
- **WHEN** it is moved to Thursday dinner
- **THEN** the change is rejected because the slot has no meal

#### Scenario: Meal cannot be moved to its own slot
- **GIVEN** the next week's Monday lunch holds "Lentejas"
- **WHEN** it is moved to Monday lunch
- **THEN** the change is rejected because the destination is the slot itself

### Requirement: Rule warnings
A slot holding a meal SHALL show one rule warning for each of these generation rules the meal breaks there: mealtime,
weekday, season and repeat gap. Warnings SHALL follow the meal's current placement and served history, whoever put the
meal in the slot. A meal deactivated after being put in a slot SHALL NOT cause a warning.

#### Scenario: One warning per broken rule
- **GIVEN** "Cocido" allows only `lunch` and has a season of January only
- **WHEN** the dinner of Monday 14 December 2026 is replaced with "Cocido"
- **THEN** that slot has two rule warnings, one for its mealtime and one for its season

#### Scenario: Warning for a meal served too recently
- **GIVEN** "Lentejas" has repeat gap 2 and was served in the current week
- **WHEN** the next week's Monday lunch is replaced with "Lentejas"
- **THEN** that slot has a rule warning for its repeat gap

#### Scenario: Warning goes away when the placement changes
- **GIVEN** the next week's Monday dinner holds "Paella", which allows only `lunch`
- **WHEN** "Paella" is changed to allow `lunch` and `dinner`
- **THEN** Monday dinner has no rule warnings

#### Scenario: Deactivated meal causes no warning
- **GIVEN** the next week's Monday lunch holds "Lentejas" and breaks no generation rule
- **WHEN** "Lentejas" is deactivated
- **THEN** Monday lunch has no rule warnings

### Requirement: Rule warnings before moving
For a meal about to be moved, the system SHALL tell for each of the other 13 slots of the week which rule warnings the
move would cause, both for the meal moved and for the meal it would swap with.

#### Scenario: Both meals checked before a move
- **GIVEN** Monday lunch holds "Paella", which allows only `lunch`, and Thursday dinner holds "Sopa", which allows only
  `dinner`
- **WHEN** the destinations for the meal in Monday lunch are asked for
- **THEN** Thursday dinner has a mealtime warning for "Paella" and another for "Sopa"
