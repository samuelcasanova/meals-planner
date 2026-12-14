# Spec Delta

## ADDED Requirements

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
