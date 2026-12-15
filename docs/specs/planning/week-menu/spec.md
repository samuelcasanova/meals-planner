# planning/week-menu Specification

## Purpose

The week menu: one plan of 14 slots per week, which weeks are open for changes, and the slot settings a person
makes by hand (pinned, empty) before and between generations.

## Requirements

### Requirement: Open weeks
The system SHALL treat the week containing today's date (Monday to Sunday, server's local date) as the current week
and the week after it as the next week. Both are open weeks. The system SHALL reject any change to a week menu of an
earlier week.

#### Scenario: Weeks on a Sunday
- **GIVEN** today is Sunday 20 December 2026
- **WHEN** the open weeks are asked for
- **THEN** the current week is the one starting Monday 14 December 2026
- **AND** the next week is the one starting Monday 21 December 2026

#### Scenario: Past week is read-only
- **GIVEN** today is Monday 21 December 2026 and the week of 14 December has a menu
- **WHEN** a slot of that menu is pinned
- **THEN** the change is rejected because the week is not open

### Requirement: Week menu slots
A week menu SHALL have exactly 14 slots, one per mealtime (`lunch`, `dinner`) on each day of its week. Each slot
SHALL either hold a meal, be empty (a person left it without a meal) or be unfilled (generation found no meal for it).
No meal SHALL appear in two slots of the same week menu.

#### Scenario: Generated menu has every slot
- **GIVEN** the next week has no menu and 30 active meals allow every slot
- **WHEN** the next week's menu is generated
- **THEN** it has 14 slots, lunch and dinner from Monday to Sunday, each holding a different meal

### Requirement: A week has no menu until its first generation
A week SHALL have no menu until the menu is first generated. Pinning, emptying or filling a slot of a week without a
menu SHALL be rejected.

#### Scenario: Pin before generating
- **GIVEN** the next week has no menu
- **WHEN** its Monday lunch slot is pinned
- **THEN** the change is rejected because the week has no menu

### Requirement: Generated menu is a draft
A week menu produced by generation SHALL be in the draft state.

#### Scenario: Draft after generation
- **WHEN** the next week's menu is generated
- **THEN** the menu is a draft

### Requirement: Pin a slot
The system SHALL let a person pin and unpin a slot of an open week's menu. Only a slot holding a meal can be pinned.
Pinning and unpinning SHALL NOT change the slot's meal.

#### Scenario: Pin keeps the meal
- **GIVEN** the next week's Monday lunch holds "Lentejas"
- **WHEN** that slot is pinned
- **THEN** the slot is pinned and still holds "Lentejas"

#### Scenario: Empty slot cannot be pinned
- **GIVEN** the next week's Saturday dinner is empty
- **WHEN** that slot is pinned
- **THEN** the change is rejected because the slot has no meal

#### Scenario: Unfilled slot cannot be pinned
- **GIVEN** the next week's Friday dinner is unfilled
- **WHEN** that slot is pinned
- **THEN** the change is rejected because the slot has no meal

#### Scenario: Current week slot pinned
- **GIVEN** the current week has a menu
- **WHEN** its Thursday dinner is pinned
- **THEN** the slot is pinned

### Requirement: Empty a slot
The system SHALL let a person empty a slot of an open week's menu, removing its meal if it holds one. Emptying a
pinned slot SHALL also unpin it.

#### Scenario: Eating out
- **GIVEN** the current week's Thursday dinner holds "Pizza casera" and is pinned
- **WHEN** that slot is emptied
- **THEN** the slot is empty and not pinned
- **AND** "Pizza casera" no longer appears in that week's menu

#### Scenario: Unfilled slot left without a meal on purpose
- **GIVEN** the next week's Friday dinner is unfilled
- **WHEN** that slot is emptied
- **THEN** the slot is empty

### Requirement: Week menu shows current meal details
When a week menu is shown, each meal SHALL appear with its current name and category from the catalog, including
meals that have been renamed or deactivated since they were put in the slot.

#### Scenario: Renamed meal
- **GIVEN** the next week's Monday lunch holds the meal "Lentejas"
- **AND** that meal was then renamed "Lentejas con chorizo"
- **WHEN** the next week's menu is shown
- **THEN** Monday lunch shows "Lentejas con chorizo"

#### Scenario: Deactivated meal stays
- **GIVEN** the next week's Monday lunch holds "Lentejas"
- **AND** "Lentejas" was then deactivated
- **WHEN** the next week's menu is shown
- **THEN** Monday lunch still holds "Lentejas"
