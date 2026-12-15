# catalog/ingredients Specification

## Purpose

The closed list of ingredients that meals refer to: what is worth remembering to buy. Ingredients can be added,
renamed and, when no meal lists them, deleted.

## Requirements

### Requirement: Ingredient name
The system SHALL store an ingredient's name with leading, trailing and repeated spaces removed, SHALL reject a
name that is then empty, and SHALL reject a name equal to another ingredient's name, comparing ignoring case,
accents and spaces.

#### Scenario: Spaces tidied in an ingredient name
- **WHEN** an ingredient "  Pan   rallado " is added
- **THEN** the list contains "Pan rallado"

#### Scenario: Same ingredient name in another spelling
- **GIVEN** the list contains "Limón"
- **WHEN** an ingredient "limon" is added
- **THEN** the addition is rejected because the name is already in the list

### Requirement: Ingredient list order
The system SHALL list ingredients alphabetically, ignoring case and accents.

#### Scenario: Case and accents ignored
- **GIVEN** the list contains "Zanahoria", "aceite" and "Ñora"
- **WHEN** the ingredients are listed
- **THEN** they are listed as "aceite", "Ñora", "Zanahoria"

### Requirement: Delete an unused ingredient
The system SHALL delete an ingredient from the list only when no meal, active or inactive, lists it.

#### Scenario: Ingredient used by an inactive meal
- **GIVEN** the inactive meal "Cocido" lists "Garbanzos"
- **WHEN** "Garbanzos" is deleted
- **THEN** the deletion is rejected because a meal lists it
