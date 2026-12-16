# planning/menu-confirmation Specification

## Purpose

Confirming a week menu and what follows from it: which meals count as served, which are in use, and the events that
tell other contexts about a confirmed menu.

## Requirements

### Requirement: Confirm a week menu
The system SHALL let a person confirm the draft of an open week, even when it has unfilled slots. Confirming SHALL NOT
change any slot. Confirming a menu that is already confirmed SHALL be rejected.

#### Scenario: Menu with unfilled slots confirmed
- **GIVEN** the next week's menu is a draft whose Friday dinner is unfilled
- **WHEN** it is confirmed
- **THEN** the menu is confirmed
- **AND** Friday dinner is still unfilled

#### Scenario: Current week confirmed late
- **GIVEN** today is Wednesday and the current week's menu is a draft
- **WHEN** it is confirmed
- **THEN** the menu is confirmed

#### Scenario: Menu confirmed twice
- **GIVEN** the next week's menu is confirmed
- **WHEN** it is confirmed
- **THEN** the change is rejected because the menu is already confirmed

### Requirement: Confirmed menu stays editable
The system SHALL accept in a confirmed menu of an open week the same slot changes as in a draft: pin, unpin, empty,
fill, replace and move. The menu SHALL stay confirmed.

#### Scenario: Meal replaced after confirming
- **GIVEN** the next week's menu is confirmed and its Monday lunch holds "Lentejas"
- **WHEN** Monday lunch is replaced with "Tortilla"
- **THEN** Monday lunch holds "Tortilla"
- **AND** the menu is still confirmed

### Requirement: Confirmation is published
Confirming a menu SHALL publish `MenuConfirmed` with the week and its 14 slots, each with its meal or none.

#### Scenario: Confirmation published with every slot
- **GIVEN** the next week's menu is a draft with Monday lunch "Lentejas" and Saturday dinner empty
- **WHEN** it is confirmed
- **THEN** `MenuConfirmed` is published for that week with 14 slots
- **AND** its Monday lunch has "Lentejas" and its Saturday dinner has no meal

### Requirement: Changes to a confirmed menu are published
A change to a confirmed menu that leaves any slot with a different meal, or with a meal where there was none, or without
the one it had, SHALL publish one `ConfirmedMenuChanged` with the week and its 14 slots after the change. No other
change SHALL publish an event.

#### Scenario: Move in a confirmed menu published once
- **GIVEN** the next week's menu is confirmed, with Monday lunch "Lentejas" and Thursday dinner "Tortilla"
- **WHEN** the meal in Monday lunch is moved to Thursday dinner
- **THEN** one `ConfirmedMenuChanged` is published, with Monday lunch "Tortilla" and Thursday dinner "Lentejas"

#### Scenario: Pin in a confirmed menu not published
- **GIVEN** the next week's menu is confirmed and its Monday lunch holds "Lentejas"
- **WHEN** that slot is pinned
- **THEN** no event is published

#### Scenario: Unfilled slot emptied in a confirmed menu not published
- **GIVEN** the next week's menu is confirmed and its Friday dinner is unfilled
- **WHEN** that slot is emptied
- **THEN** no event is published

#### Scenario: Change to a draft not published
- **GIVEN** the next week's menu is a draft and its Monday lunch holds "Lentejas"
- **WHEN** Monday lunch is replaced with "Tortilla"
- **THEN** no event is published

### Requirement: Served meals
A meal SHALL count as served in a week while that week's confirmed menu holds it, and in no other case. When it was
served in several earlier weeks, the latest SHALL count for its repeat gap, its score and its suggestions.

#### Scenario: Meal in a draft is not served
- **GIVEN** "Lentejas" has repeat gap 2 and is in the current week's menu, which is a draft
- **WHEN** the next week's Monday lunch is replaced with "Lentejas"
- **THEN** that slot has no rule warning for its repeat gap

#### Scenario: Meal taken out of a confirmed menu is not served
- **GIVEN** the current week's menu is confirmed and its Sunday lunch holds "Paella", which has repeat gap 2
- **WHEN** Sunday lunch is emptied
- **AND** the next week's Sunday lunch is replaced with "Paella"
- **THEN** that slot has no rule warning for its repeat gap

#### Scenario: Meal put back in a confirmed menu is served again
- **GIVEN** the next week's menu is confirmed and its Monday lunch held "Lentejas" until that slot was emptied
- **WHEN** Monday lunch is replaced with "Lentejas"
- **THEN** Monday lunch holds "Lentejas", with no rule warning for its repeat gap
- **AND** "Lentejas" is served in that week

#### Scenario: Latest week served counts
- **GIVEN** "Lentejas" was served 6 weeks and 2 weeks before the next week
- **WHEN** replacements for a slot of the next week are searched with "lentejas"
- **THEN** "Lentejas" was last served 2 weeks before

### Requirement: Meals in use
A meal SHALL be in use when it is served in any week, past or open, or when the draft of an open week holds it.

#### Scenario: Meal in an open week's draft is in use
- **GIVEN** "Lentejas" was never served and is in the next week's menu, which is a draft
- **WHEN** it is asked whether "Lentejas" is in use
- **THEN** it is in use because an open week's draft holds it

#### Scenario: Meal served long ago is in use
- **GIVEN** "Lentejas" was served 60 weeks before the current week and no open week's menu holds it
- **WHEN** it is asked whether "Lentejas" is in use
- **THEN** it is in use because it was served

#### Scenario: Meal only in a past draft is not in use
- **GIVEN** "Lentejas" is only in the menu of an earlier week, which was never confirmed
- **WHEN** it is asked whether "Lentejas" is in use
- **THEN** it is not in use
