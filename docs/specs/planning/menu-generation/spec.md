# planning/menu-generation Specification

## Purpose

Choosing meals for slots by the generation rules: generating the next week's menu, and filling a single slot.
Generation never relaxes a rule. A slot that no meal fits stays unfilled, a sign that the catalog needs more meals.

## Requirements

### Requirement: Only the next week can be generated
The system SHALL generate a menu only for the next week, and SHALL reject generating any other week.

#### Scenario: Current week cannot be generated
- **WHEN** the current week's menu is generated
- **THEN** generation is rejected because only the next week can be generated

### Requirement: Generation leaves pinned and empty slots as they are
Generating a week that already has a menu SHALL choose again for every slot that is neither pinned nor empty,
unfilled slots included, and SHALL leave pinned and empty slots unchanged. A meal in a pinned slot SHALL NOT be
chosen for another slot.

#### Scenario: Regenerate around pinned and empty slots
- **GIVEN** the next week's menu has Monday lunch "Lentejas" pinned and Saturday dinner empty
- **WHEN** the next week's menu is generated again
- **THEN** Monday lunch still holds "Lentejas" and is pinned
- **AND** Saturday dinner is still empty
- **AND** no other slot holds "Lentejas"

#### Scenario: Unfilled slot tried again
- **GIVEN** the next week's Friday dinner is unfilled because no meal allowed it
- **AND** a meal "Merluza" that allows only Friday dinner was then added to the catalog
- **WHEN** the next week's menu is generated again
- **THEN** Friday dinner holds "Merluza"

### Requirement: Generation rules
A meal chosen for a slot SHALL be active, SHALL allow the slot's mealtime and the slot's weekday, SHALL have the
month of the slot's date in its season (an empty season allows every month), SHALL NOT already be in another slot of
the same week, and SHALL be past its repeat gap.

#### Scenario: Mealtime and weekday respected
- **GIVEN** "Paella" allows only `lunch` on `sunday`
- **WHEN** the next week's menu is generated and holds "Paella"
- **THEN** "Paella" is in the Sunday lunch slot

#### Scenario: Inactive meal never chosen
- **GIVEN** "Fabada" is inactive
- **WHEN** the next week's menu is generated
- **THEN** no slot holds "Fabada"

#### Scenario: Season checked per slot date
- **GIVEN** the next week runs from Monday 28 December 2026 to Sunday 3 January 2027
- **AND** "Cocido" has a season of January only
- **WHEN** the next week's menu is generated and holds "Cocido"
- **THEN** "Cocido" is in a slot dated 1, 2 or 3 January 2027

### Requirement: Repeat gap against served history
A meal served in week W SHALL be chosen for week W+N or later only, where N is its repeat gap. A meal never served is
past its gap.

#### Scenario: Served last week with gap 2
- **GIVEN** "Lentejas" has repeat gap 2 and was served in the current week
- **WHEN** the next week's menu is generated
- **THEN** no slot holds "Lentejas"

#### Scenario: Gap 1 allows every week
- **GIVEN** "Tortilla" has repeat gap 1 and was served in the current week
- **AND** "Tortilla" allows only Monday dinner, and no other meal allows it
- **WHEN** the next week's menu is generated
- **THEN** Monday dinner holds "Tortilla"

### Requirement: Highest score is chosen
Among the meals the generation rules allow for a slot, unless one of them is fixed to that slot, the system SHALL
choose the one with the highest score: the weeks since it was last served, at most 8, plus a random amount from 0 up to
but not including 3, drawn anew for each meal and slot. A meal never served counts as 8 weeks.

#### Scenario: Long unserved meal beats the random amount
- **GIVEN** only "Lentejas", last served 6 weeks before the next week, and "Tortilla", last served 3 weeks before it,
  allow Monday dinner, and they allow no other slot
- **WHEN** the next week's menu is generated
- **THEN** Monday dinner holds "Lentejas"

#### Scenario: Two generations differ
- **GIVEN** a catalog of 30 meals never served that allow every slot
- **WHEN** the next week's menu is generated several times
- **THEN** not every generated menu is the same

### Requirement: Slots with fewest candidates first
Generation SHALL choose meals one slot at a time, starting with the slot that has the fewest meals allowed by the
generation rules, counted before any meal is chosen. Slots with the same count SHALL go in calendar order.

#### Scenario: Meal kept for the slot that needs it
- **GIVEN** "Merluza" is the only meal that allows Friday dinner, and it also allows Monday dinner
- **AND** many other meals allow Monday dinner
- **WHEN** the next week's menu is generated
- **THEN** Friday dinner holds "Merluza"

### Requirement: Slot without candidates stays unfilled
When no meal fits a slot at its turn, generation SHALL leave that slot unfilled, SHALL go on with the other slots and
SHALL produce the menu.

#### Scenario: No meal allows the slot
- **GIVEN** no active meal allows `dinner` on `friday`, and there are plenty of meals for every other slot
- **WHEN** the next week's menu is generated
- **THEN** Friday dinner is unfilled
- **AND** the other 13 slots hold a meal

#### Scenario: Too few meals for several slots
- **GIVEN** only two active meals allow `dinner`, both on every weekday and neither for `lunch`
- **WHEN** the next week's menu is generated
- **THEN** two dinner slots hold a meal and five are unfilled

### Requirement: Fill a slot
The system SHALL let a person fill an empty or unfilled slot of an open week's menu with a meal chosen as generation
does, leaving every other slot unchanged. When no meal fits, filling SHALL be rejected and the slot SHALL stay as it
was. Filling a slot that holds a meal SHALL be rejected.

#### Scenario: Back home for dinner
- **GIVEN** the current week's Thursday dinner is empty
- **WHEN** that slot is filled
- **THEN** it holds an active meal that allows Thursday dinner and is in no other slot of that week

#### Scenario: Nothing fits
- **GIVEN** the next week's Friday dinner is empty and every meal that allows it is already in the week
- **WHEN** that slot is filled
- **THEN** filling is rejected because no meal fits Friday dinner
- **AND** the slot stays empty

#### Scenario: Slot already holds a meal
- **GIVEN** the next week's Monday lunch holds "Lentejas"
- **WHEN** that slot is filled
- **THEN** filling is rejected because the slot already holds a meal

### Requirement: Only a draft can be generated again
The system SHALL reject generating a week whose menu is confirmed, and SHALL leave that menu unchanged.

#### Scenario: Confirmed menu cannot be generated again
- **GIVEN** the next week's menu is confirmed
- **WHEN** the next week's menu is generated again
- **THEN** generation is rejected because the menu is already confirmed
- **AND** every slot holds what it held before

### Requirement: Fixed meal goes in its slot
When a meal is chosen for a slot, by generating or by filling, and the generation rules allow the meal fixed to that
slot, the system SHALL choose that meal whatever its score. When the rules don't allow it, the slot SHALL be given a
meal as any other slot.

#### Scenario: Fixed meal served last week chosen again
- **GIVEN** "Pizza" is fixed to Sunday dinner and was served in the current week
- **AND** many meals never served allow Sunday dinner
- **WHEN** the next week's menu is generated
- **THEN** Sunday dinner holds "Pizza"

#### Scenario: Fixed meal out of season
- **GIVEN** "Gazpacho" is fixed to Monday dinner with a season of July only, and the next week is in December
- **AND** other meals allow Monday dinner
- **WHEN** the next week's menu is generated
- **THEN** Monday dinner holds another meal

#### Scenario: Inactive fixed meal not chosen
- **GIVEN** "Pizza" is fixed to Sunday dinner and is inactive
- **AND** other meals allow Sunday dinner
- **WHEN** the next week's menu is generated
- **THEN** Sunday dinner holds another meal

#### Scenario: Fixed meal pinned in another slot
- **GIVEN** "Pizza" is fixed to Sunday dinner, and the next week's Wednesday dinner holds "Pizza" and is pinned
- **AND** other meals allow Sunday dinner
- **WHEN** the next week's menu is generated again
- **THEN** Wednesday dinner still holds "Pizza"
- **AND** Sunday dinner holds another meal

#### Scenario: Another meal pinned in the slot of a fixed meal
- **GIVEN** "Pizza" is fixed to Sunday dinner, and the next week's Sunday dinner holds "Tortilla" and is pinned
- **WHEN** the next week's menu is generated again
- **THEN** Sunday dinner still holds "Tortilla"
- **AND** no slot holds "Pizza"

#### Scenario: Slot of a fixed meal filled
- **GIVEN** "Pizza" is fixed to Sunday dinner, and the current week's Sunday dinner is empty
- **AND** no slot of the current week holds "Pizza"
- **WHEN** that slot is filled
- **THEN** it holds "Pizza"
