# Spec Delta

## ADDED Requirements

### Requirement: Only a draft can be generated again
The system SHALL reject generating a week whose menu is confirmed, and SHALL leave that menu unchanged.

#### Scenario: Confirmed menu cannot be generated again
- **GIVEN** the next week's menu is confirmed
- **WHEN** the next week's menu is generated again
- **THEN** generation is rejected because the menu is already confirmed
- **AND** every slot holds what it held before
