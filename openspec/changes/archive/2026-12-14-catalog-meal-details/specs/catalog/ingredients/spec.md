# Spec Delta

## ADDED Requirements

### Requirement: Delete an unused ingredient
The system SHALL delete an ingredient from the list only when no meal, active or inactive, lists it.

#### Scenario: Ingredient used by an inactive meal
- **GIVEN** the inactive meal "Cocido" lists "Garbanzos"
- **WHEN** "Garbanzos" is deleted
- **THEN** the deletion is rejected because a meal lists it
