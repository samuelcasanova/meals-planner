# 0010: Events are dispatched in-process after saving, without an outbox

- Status: Accepted
- Date: 2026-12-15

## Context

Confirming a week menu, and changing a confirmed one, must tell other contexts. Shopping (row 8) is the first reader. Design: [planning-confirm](../../openspec/changes/archive/2026-12-16-planning-confirm/design.md).

## Decision

- **Who derives the event:** `ChangeOpenWeekMenu` compares the menu before and after the change (`WeekMenu.deriveEventSince`) and publishes after saving.
  - Considered: the aggregate collecting its own events. Rejected: `WeekMenu` is immutable and a stored copy would keep its events, so they could be published twice.
  - Considered: each use case publishing its own. Rejected: six places to remember, and each would repeat "did a meal change?".
- **How it is delivered:** `InProcessEventBus` (`src/platform/events/`) awaits each handler in the order they subscribed, after the menu is saved. A handler that fails is logged; the request and the other handlers carry on.
  - Considered: an outbox table. Rejected: a table, a poller and a clean-up for a gap of milliseconds with one planner.
  - Considered: running handlers in the same transaction. Rejected: an error in Shopping would undo a menu change.
  - Considered: Node's `EventEmitter`. Rejected: it calls listeners synchronously and ignores what they return, and its docs warn against [async handlers](https://nodejs.org/api/events.html#capture-rejections-of-promises).

## Consequences

- If the process dies between saving and dispatch, or a handler fails, the event is lost.
- Row 8 covers it: Shopping reconciles the confirmed menus of the open weeks on start-up. That works because every event carries the full slot list, so handling the same state twice is harmless.
- A new slot change gets its event for free, since it goes through `ChangeOpenWeekMenu`.
- A slow handler delays the answer to the request, because handlers are awaited so the list is up to date when the request answers.
