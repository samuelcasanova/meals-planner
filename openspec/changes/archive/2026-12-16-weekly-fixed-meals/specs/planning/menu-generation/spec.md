# Spec Delta

## MODIFIED Requirements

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

## ADDED Requirements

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
