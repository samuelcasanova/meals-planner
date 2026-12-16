# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

### Requirement: Deactivate and reactivate a meal
The system SHALL let a person deactivate a meal, whether or not it is in use: it stays in the catalog, inactive, with
all its details, until it is reactivated.

#### Scenario: Deactivated and reactivated
- **GIVEN** an active meal "Pizza" with ingredients and a placement
- **WHEN** "Pizza" is deactivated
- **THEN** the catalog still contains "Pizza", inactive, with the same ingredients and placement
- **AND** reactivating "Pizza" makes it active again
