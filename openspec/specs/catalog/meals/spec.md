# catalog/meals Specification

## Purpose

The catalog is the closed list of meals that every week menu is built from. This capability covers adding
meals to the catalog and reading it back.

## Requirements

### Requirement: Add a meal to the catalog
The system SHALL add a meal to the catalog given a name and a category (`green`, `blue` or `red`). A new meal
is active. Leading, trailing and repeated spaces in the name are removed before it is stored.

#### Scenario: Meal added
- **GIVEN** a catalog without a meal named "Lentejas"
- **WHEN** a meal "Lentejas" with category `green` is added
- **THEN** the catalog contains an active meal "Lentejas" with category `green`

#### Scenario: Spaces tidied
- **WHEN** a meal "  Pollo   al horno " is added
- **THEN** the catalog contains a meal named "Pollo al horno"

### Requirement: Meal name is unique in the catalog
The system SHALL reject adding a meal whose name equals the name of a meal already in the catalog, comparing
names ignoring case, accents and spaces, and SHALL leave the catalog unchanged.

#### Scenario: Same name in another spelling
- **GIVEN** the catalog contains "Fajitas de pollo"
- **WHEN** a meal "fajitas de  POLLO" is added
- **THEN** the addition is rejected because the name is already in the catalog
- **AND** the catalog still contains one meal named "Fajitas de pollo"

#### Scenario: Accents ignored
- **GIVEN** the catalog contains "Salmón al horno"
- **WHEN** a meal "Salmon al horno" is added
- **THEN** the addition is rejected because the name is already in the catalog

### Requirement: Meal name and category are required
The system SHALL reject a meal whose name is empty after removing spaces, or whose category is not one of
`green`, `blue` or `red`.

#### Scenario: Empty name
- **WHEN** a meal with name "   " is added
- **THEN** the addition is rejected because the name is required

#### Scenario: Unknown category
- **WHEN** a meal "Paella" with category `yellow` is added
- **THEN** the addition is rejected because the category is not valid

### Requirement: List the catalog
The system SHALL list every meal in the catalog with its name, category and active flag, ordered by name
alphabetically, ignoring case and accents.

#### Scenario: Alphabetical order
- **GIVEN** the catalog contains "Tortilla", "Ensalada" and "Albóndigas"
- **WHEN** the catalog is listed
- **THEN** the meals are listed as "Albóndigas", "Ensalada", "Tortilla"

#### Scenario: Empty catalog
- **GIVEN** a catalog with no meals
- **WHEN** the catalog is listed
- **THEN** the list is empty

### Requirement: Catalog survives restarts
The system SHALL keep every added meal when the application is stopped and started again.

#### Scenario: Restart
- **GIVEN** the meal "Lentejas" was added
- **WHEN** the application is stopped and started again
- **THEN** listing the catalog includes "Lentejas"
