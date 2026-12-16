# Spec Delta

## MODIFIED Requirements

### Requirement: Placement of a meal
The system SHALL give every meal a placement: allowed mealtimes (`lunch`, `dinner`), allowed weekdays, a season
(a set of months; empty means all year), a repeat gap from 1 to 8 and whether the meal is fixed. A meal added without
a placement gets both mealtimes, every weekday, all year and repeat gap 2, and is not fixed. A placement with no
mealtime or no weekday SHALL be rejected.

#### Scenario: Default placement
- **WHEN** a meal is added without a placement
- **THEN** its placement allows `lunch` and `dinner`, every weekday, all year, with repeat gap 2
- **AND** the meal is not fixed

#### Scenario: No mealtime
- **WHEN** a meal is given a placement with no mealtime
- **THEN** the addition or edit is rejected because at least one mealtime is required

#### Scenario: Repeat gap out of range
- **WHEN** a meal is given a placement with repeat gap 9
- **THEN** the addition or edit is rejected because the repeat gap must be from 1 to 8

## ADDED Requirements

### Requirement: Fixed meal has one slot
The placement of a fixed meal SHALL allow exactly one weekday and one mealtime. Its repeat gap SHALL be 1, whatever
gap is given.

#### Scenario: Fixed meal with two weekdays
- **WHEN** "Pizza" is fixed with `dinner` on `friday` and `sunday`
- **THEN** the addition or edit is rejected because a fixed meal needs exactly one slot

#### Scenario: Fixed meal with both mealtimes
- **WHEN** "Pizza" is fixed with `lunch` and `dinner` on `sunday`
- **THEN** the addition or edit is rejected because a fixed meal needs exactly one slot

#### Scenario: Fixed meal can repeat every week
- **GIVEN** "Pizza" has repeat gap 2
- **WHEN** "Pizza" is fixed to `dinner` on `sunday`
- **THEN** its repeat gap is 1

### Requirement: One fixed meal per slot
The system SHALL reject fixing a meal to the weekday and mealtime of another fixed meal, active or inactive, SHALL tell
which meal has that slot, and SHALL leave the catalog unchanged.

#### Scenario: Slot already has a fixed meal
- **GIVEN** "Embutidos" is fixed to `dinner` on `friday`
- **WHEN** "Pizza" is fixed to `dinner` on `friday`
- **THEN** the addition or edit is rejected because "Embutidos" already has that slot

#### Scenario: Lunch and dinner of one day with a fixed meal each
- **GIVEN** "Pizza" is fixed to `dinner` on `sunday`
- **WHEN** "Paella" is fixed to `lunch` on `sunday`
- **THEN** both meals are fixed

#### Scenario: Inactive fixed meal keeps its slot
- **GIVEN** "Pizza" is fixed to `dinner` on `sunday` and is inactive
- **WHEN** "Hamburguesas" is fixed to `dinner` on `sunday`
- **THEN** the addition or edit is rejected because "Pizza" already has that slot

#### Scenario: Slot free once its meal is no longer fixed
- **GIVEN** "Pizza" was fixed to `dinner` on `sunday` and is no longer fixed, though it still allows that slot
- **WHEN** "Hamburguesas" is fixed to `dinner` on `sunday`
- **THEN** "Hamburguesas" is fixed to `dinner` on `sunday`
