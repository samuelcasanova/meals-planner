# catalog/meals Specification

## Purpose

The catalog is the closed list of meals that every week menu is built from. This capability covers adding and
editing meals with their ingredients and placement, searching and filtering the catalog, and deactivating
and deleting meals.

## Requirements

### Requirement: Add a meal to the catalog
The system SHALL add a meal to the catalog given a name, a category (`green`, `blue` or `red`), its
ingredients and its placement. A new meal is active. Leading, trailing and repeated spaces in the name are
removed before it is stored.

#### Scenario: Spaces tidied
- **WHEN** a meal "  Pollo   al horno " is added
- **THEN** the catalog contains a meal named "Pollo al horno"

### Requirement: Meal name is unique in the catalog
The system SHALL reject adding or renaming a meal when its name equals the name of another meal in the
catalog, comparing names ignoring case, accents and spaces, and SHALL leave the catalog unchanged.

#### Scenario: Same name in another spelling
- **GIVEN** the catalog contains "Fajitas de pollo"
- **WHEN** a meal "fajitas de  POLLO" is added
- **THEN** the addition is rejected because the name is already in the catalog
- **AND** the catalog still contains one meal named "Fajitas de pollo"

#### Scenario: Accents ignored
- **GIVEN** the catalog contains "Salmón al horno"
- **WHEN** a meal "Salmon al horno" is added
- **THEN** the addition is rejected because the name is already in the catalog

#### Scenario: Rename to another meal's name
- **GIVEN** the catalog contains "Lentejas" and "Garbanzos"
- **WHEN** "Garbanzos" is renamed to "lentejas"
- **THEN** the rename is rejected because the name is already in the catalog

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
The system SHALL list every meal in the catalog, active or inactive, with its name, category, ingredients,
placement and active flag, ordered by name alphabetically, ignoring case and accents.

#### Scenario: Alphabetical order
- **GIVEN** the catalog contains "Tortilla", "Ensalada" and "Albóndigas"
- **WHEN** the catalog is listed
- **THEN** the meals are listed as "Albóndigas", "Ensalada", "Tortilla"

#### Scenario: Inactive meals listed
- **GIVEN** the catalog contains an active "Tortilla" and an inactive "Ensalada"
- **WHEN** the catalog is listed
- **THEN** both meals are listed, "Ensalada" marked as inactive

### Requirement: Ingredients of a meal
The system SHALL let a meal list ingredients from the ingredient list, in the order given, or none, and SHALL
reject a meal that lists the same ingredient twice.

#### Scenario: Same ingredient twice
- **WHEN** a meal is given the ingredients "Cebolla", "Tomate" and "Cebolla"
- **THEN** the addition or edit is rejected because an ingredient is listed twice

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

### Requirement: Search the catalog
The system SHALL narrow the catalog listing to meals whose name or any ingredient contains the search text,
comparing ignoring case, accents and spaces.

#### Scenario: Match by ingredient, accents ignored
- **GIVEN** "Cocido" lists ingredient "Garbanzos" and "Salmón al horno" lists "Limón"
- **WHEN** the catalog is searched for "limon"
- **THEN** only "Salmón al horno" is listed

### Requirement: Filter the catalog by category
The system SHALL narrow the catalog listing to the meals of one category when a category is given, combined
with the search text when both are given.

#### Scenario: Category and search combined
- **GIVEN** the catalog contains "Ensalada de pasta" (`green`), "Pasta carbonara" (`red`) and "Ensalada" (`green`)
- **WHEN** the catalog is searched for "pasta" in category `green`
- **THEN** only "Ensalada de pasta" is listed

### Requirement: Delete a meal that is not in use
The system SHALL delete a meal, active or inactive, from the catalog only when Planning does not have it in use. The
rejection SHALL tell whether the meal was served or is in an open week's draft. The ingredients the meal listed SHALL
stay in the ingredient list.

#### Scenario: Unused meal deleted
- **GIVEN** the meal "Fabada" lists "Chorizo" and is not in use
- **WHEN** "Fabada" is deleted
- **THEN** the catalog no longer contains "Fabada"
- **AND** the ingredient list still contains "Chorizo"

#### Scenario: Served meal cannot be deleted
- **GIVEN** the meal "Lentejas" is in use because it was served
- **WHEN** "Lentejas" is deleted
- **THEN** the deletion is rejected because the meal was served
- **AND** the catalog still contains "Lentejas"

#### Scenario: Meal in an open week's draft cannot be deleted
- **GIVEN** the meal "Lentejas" is in use because an open week's draft holds it
- **WHEN** "Lentejas" is deleted
- **THEN** the deletion is rejected because an open week's draft holds the meal
- **AND** the catalog still contains "Lentejas"

### Requirement: Deactivate and reactivate a meal
The system SHALL let a person deactivate a meal, whether or not it is in use: it stays in the catalog, inactive, with
all its details, until it is reactivated.

#### Scenario: Deactivated and reactivated
- **GIVEN** an active meal "Pizza" with ingredients and a placement
- **WHEN** "Pizza" is deactivated
- **THEN** the catalog still contains "Pizza", inactive, with the same ingredients and placement
- **AND** reactivating "Pizza" makes it active again

### Requirement: Initial import
The system SHALL load an initial import, a list of meals each with a name, a category and ingredient names,
into an empty catalog: one with no meals and no ingredients. The import SHALL be all or nothing: if any meal is
rejected by the catalog's rules, or the catalog is not empty, nothing is added. Ingredient names that are equal
(ignoring case, accents and spaces) SHALL become one ingredient. An entry still marked for review SHALL be
rejected.

#### Scenario: Shared ingredient created once
- **GIVEN** an empty catalog
- **WHEN** an initial import adds "Lentejas" with ingredient "Chorizo" and "Cocido" with ingredient "chorizo"
- **THEN** the catalog contains both meals, active, with the default placement
- **AND** the ingredient list contains one ingredient "Chorizo", listed by both meals

#### Scenario: Catalog not empty
- **GIVEN** a catalog that contains "Pizza"
- **WHEN** an initial import is loaded
- **THEN** the import is rejected because the catalog is not empty
- **AND** the catalog still contains only "Pizza"

#### Scenario: One invalid meal rejects the whole import
- **GIVEN** an empty catalog
- **WHEN** an initial import adds "Sopa" and then "sopa"
- **THEN** the import is rejected because the name "sopa" is already in the catalog
- **AND** the catalog is still empty

#### Scenario: Entry still marked for review
- **GIVEN** an empty catalog
- **WHEN** an initial import contains "Fajitas" still marked for review
- **THEN** the import is rejected naming "Fajitas"
- **AND** the catalog is still empty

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
