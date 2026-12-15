import { describe, expect, it } from 'vitest';
import { MealId } from '../../shared-kernel/MealId.ts';
import { WeekId } from '../../shared-kernel/WeekId.ts';
import { MealTwiceInWeekError } from './MealTwiceInWeekError.ts';
import { SlotRef } from '../../shared-kernel/SlotRef.ts';
import { InvalidWeekMenuError } from './InvalidWeekMenuError.ts';
import { MenuAlreadyConfirmedError } from './MenuAlreadyConfirmedError.ts';
import { MoveToSameSlotError } from './MoveToSameSlotError.ts';
import { SlotHasMealError } from './SlotHasMealError.ts';
import { SlotHasNoMealError } from './SlotHasNoMealError.ts';
import { SlotNotInWeekError } from './SlotNotInWeekError.ts';
import { WeekMenu } from './WeekMenu.ts';

const week = WeekId.from('2026-12-21');

const stateAt = (of: WeekMenu, ref: SlotRef) => of.slots.find((slot) => slot.ref.equals(ref))!.state;

describe('WeekMenu.generate', () => {
  it('Draft after generation', () => {
    const menu = WeekMenu.generate(week, new Map());

    expect(menu.week).toBe(week);
    expect(menu.status).toBe('draft');
    expect(menu.slots).toHaveLength(14);
    expect(menu.slots[0]!.ref.key).toBe('2026-12-21 lunch');
    expect(menu.slots[13]!.ref.key).toBe('2026-12-27 dinner');
  });

  it('holds the assigned meals unpinned and leaves the other slots unfilled', () => {
    const lentejas = MealId.generate();

    const menu = WeekMenu.generate(week, new Map([['2026-12-21 lunch', lentejas]]));

    expect(menu.slots[0]!.state).toEqual({ kind: 'meal', mealId: lentejas, pinned: false });
    expect(menu.slots.slice(1).every(({ state }) => state.kind === 'unfilled')).toBe(true);
  });

  it('rejects a meal in two slots', () => {
    const lentejas = MealId.generate();
    const assignment = new Map([
      ['2026-12-21 lunch', lentejas],
      ['2026-12-22 lunch', lentejas],
    ]);

    expect(() => WeekMenu.generate(week, assignment)).toThrow(MealTwiceInWeekError);
  });
});

describe('WeekMenu.from', () => {
  const storedSlots = (menu: WeekMenu) =>
    menu.slots.map(({ ref, state }) => ({
      date: ref.date,
      mealtime: ref.mealtime,
      mealId: state.kind === 'meal' ? state.mealId.value : null,
      pinned: state.kind === 'meal' && state.pinned,
      empty: state.kind === 'empty',
    }));

  it('rebuilds a menu from its stored slots in any order', () => {
    const lentejas = MealId.generate();
    const generated = WeekMenu.generate(week, new Map([['2026-12-21 lunch', lentejas]]));

    const rebuilt = WeekMenu.from({
      week: week.value,
      status: 'draft',
      slots: storedSlots(generated).reverse(),
    });

    expect(rebuilt).toEqual(generated);
  });

  it('rejects stored slots that are not the 14 of the week', () => {
    const slots = storedSlots(WeekMenu.generate(week, new Map())).slice(1);

    expect(() => WeekMenu.from({ week: week.value, status: 'draft', slots })).toThrow(InvalidWeekMenuError);
  });

  it('rejects an unknown status', () => {
    const slots = storedSlots(WeekMenu.generate(week, new Map()));

    expect(() => WeekMenu.from({ week: week.value, status: 'archived', slots })).toThrow(InvalidWeekMenuError);
  });

  it('rebuilds a confirmed menu', () => {
    const slots = storedSlots(WeekMenu.generate(week, new Map()));

    expect(WeekMenu.from({ week: week.value, status: 'confirmed', slots }).status).toBe('confirmed');
  });
});

describe('WeekMenu.confirm', () => {
  const monday = SlotRef.from('2026-12-21', 'lunch');
  const thursday = SlotRef.from('2026-12-24', 'dinner');
  const lentejas = MealId.generate();
  const draft = WeekMenu.generate(week, new Map([[monday.key, lentejas]]));

  it('confirms a draft and leaves every slot as it was', () => {
    const confirmed = draft.confirm();

    expect(confirmed.status).toBe('confirmed');
    expect(confirmed.slots).toEqual(draft.slots);
  });

  it('leaves the draft as it was', () => {
    draft.confirm();

    expect(draft.status).toBe('draft');
  });

  it('Menu confirmed twice', () => {
    expect(() => draft.confirm().confirm()).toThrow(MenuAlreadyConfirmedError);
  });

  it('cannot be regenerated once confirmed', () => {
    expect(() => draft.confirm().regenerate(new Map())).toThrow(MenuAlreadyConfirmedError);
  });

  it.each([
    ['pin', (menu: WeekMenu) => menu.pin(monday)],
    ['unpin', (menu: WeekMenu) => menu.unpin(monday)],
    ['empty', (menu: WeekMenu) => menu.empty(monday)],
    ['fill', (menu: WeekMenu) => menu.fill(thursday, MealId.generate())],
    ['replace', (menu: WeekMenu) => menu.replace(monday, MealId.generate())],
    ['move', (menu: WeekMenu) => menu.move(monday, thursday)],
  ])('stays confirmed after a %s', (_, change) => {
    expect(change(draft.confirm()).status).toBe('confirmed');
  });
});

describe('WeekMenu pin and unpin', () => {
  const monday = SlotRef.from('2026-12-21', 'lunch');
  const friday = SlotRef.from('2026-12-25', 'dinner');
  const lentejas = MealId.generate();
  const menu = WeekMenu.generate(week, new Map([[monday.key, lentejas]]));

  it('pins a slot and keeps its meal', () => {
    expect(stateAt(menu.pin(monday), monday)).toEqual({ kind: 'meal', mealId: lentejas, pinned: true });
  });

  it('unpins a pinned slot and keeps its meal', () => {
    expect(stateAt(menu.pin(monday).unpin(monday), monday)).toEqual({ kind: 'meal', mealId: lentejas, pinned: false });
  });

  it('leaves the original menu as it was', () => {
    menu.pin(monday);

    expect(stateAt(menu, monday)).toEqual({ kind: 'meal', mealId: lentejas, pinned: false });
  });

  it('cannot pin an unfilled slot', () => {
    expect(() => menu.pin(friday)).toThrow(SlotHasNoMealError);
  });

  it('cannot pin a slot of another week', () => {
    expect(() => menu.pin(SlotRef.from('2026-12-28', 'lunch'))).toThrow(SlotNotInWeekError);
  });

  it('leaves an unpinned slot without a meal as it is when unpinning', () => {
    expect(stateAt(menu.unpin(friday), friday)).toEqual({ kind: 'unfilled' });
  });
});

describe('WeekMenu.regenerate', () => {
  const monday = SlotRef.from('2026-12-21', 'lunch');
  const tuesday = SlotRef.from('2026-12-22', 'lunch');
  const saturday = SlotRef.from('2026-12-26', 'dinner');
  const friday = SlotRef.from('2026-12-25', 'dinner');

  it('keeps pinned slots and chooses again for the others', () => {
    const lentejas = MealId.generate();
    const tortilla = MealId.generate();
    const merluza = MealId.generate();
    const menu = WeekMenu.generate(
      week,
      new Map([
        [monday.key, lentejas],
        [tuesday.key, tortilla],
      ]),
    ).pin(monday);

    const again = menu.regenerate(new Map([[friday.key, merluza]]));

    expect(stateAt(again, monday)).toEqual({ kind: 'meal', mealId: lentejas, pinned: true });
    expect(stateAt(again, tuesday)).toEqual({ kind: 'unfilled' });
    expect(stateAt(again, friday)).toEqual({ kind: 'meal', mealId: merluza, pinned: false });
    expect(again.status).toBe('draft');
  });

  it('leaves empty slots as they are', () => {
    const slots = WeekMenu.generate(week, new Map()).slots.map(({ ref }) => ({
      date: ref.date,
      mealtime: ref.mealtime,
      mealId: null,
      pinned: false,
      empty: ref.equals(saturday),
    }));
    const menu = WeekMenu.from({ week: week.value, status: 'draft', slots });

    const again = menu.regenerate(new Map([[saturday.key, MealId.generate()]]));

    expect(stateAt(again, saturday)).toEqual({ kind: 'empty' });
  });

  it('rejects a pinned meal chosen for another slot', () => {
    const lentejas = MealId.generate();
    const menu = WeekMenu.generate(week, new Map([[monday.key, lentejas]])).pin(monday);

    expect(() => menu.regenerate(new Map([[tuesday.key, lentejas]]))).toThrow(MealTwiceInWeekError);
  });

  it('lists the slots to choose for and the meals already taken', () => {
    const lentejas = MealId.generate();
    const menu = WeekMenu.generate(week, new Map([[monday.key, lentejas]])).pin(monday);

    expect(menu.slotsToGenerate()).toHaveLength(13);
    expect(menu.slotsToGenerate().some((ref) => ref.equals(monday))).toBe(false);
    expect([...menu.pinnedMealIds()]).toEqual([lentejas.value]);
  });
});

describe('WeekMenu empty and fill', () => {
  const monday = SlotRef.from('2026-12-21', 'lunch');
  const friday = SlotRef.from('2026-12-25', 'dinner');
  const lentejas = MealId.generate();
  const menu = WeekMenu.generate(week, new Map([[monday.key, lentejas]]));

  it('empties a slot and frees its meal', () => {
    const emptied = menu.empty(monday);

    expect(stateAt(emptied, monday)).toEqual({ kind: 'empty' });
    expect(emptied.mealIds().size).toBe(0);
  });

  it('unpins a pinned slot when emptying it', () => {
    expect(stateAt(menu.pin(monday).empty(monday), monday)).toEqual({ kind: 'empty' });
  });

  it('Unfilled slot left without a meal on purpose', () => {
    expect(stateAt(menu.empty(friday), friday)).toEqual({ kind: 'empty' });
  });

  it('Empty slot cannot be pinned', () => {
    expect(() => menu.empty(monday).pin(monday)).toThrow(SlotHasNoMealError);
  });

  it.each([
    ['empty', menu.empty(friday)],
    ['unfilled', menu],
  ])('fills an %s slot with an unpinned meal', (_, source) => {
    const tortilla = MealId.generate();

    expect(stateAt(source.fill(friday, tortilla), friday)).toEqual({ kind: 'meal', mealId: tortilla, pinned: false });
  });

  it('rejects filling a slot that holds a meal', () => {
    expect(() => menu.fill(monday, MealId.generate())).toThrow(SlotHasMealError);
  });

  it('rejects filling with a meal already in the week', () => {
    expect(() => menu.fill(friday, lentejas)).toThrow(MealTwiceInWeekError);
  });
});

describe('WeekMenu.replace', () => {
  const monday = SlotRef.from('2026-12-21', 'lunch');
  const thursday = SlotRef.from('2026-12-24', 'dinner');
  const friday = SlotRef.from('2026-12-25', 'dinner');
  const lentejas = MealId.generate();
  const pizza = MealId.generate();
  const menu = WeekMenu.generate(
    week,
    new Map([
      [monday.key, lentejas],
      [thursday.key, pizza],
    ]),
  );

  it('Replaced slot stays pinned', () => {
    const tortilla = MealId.generate();

    const replaced = menu.pin(monday).replace(monday, tortilla);

    expect(stateAt(replaced, monday)).toEqual({ kind: 'meal', mealId: tortilla, pinned: true });
    expect(replaced.mealIds().has(lentejas.value)).toBe(false);
  });

  it('keeps an unpinned slot unpinned', () => {
    const tortilla = MealId.generate();

    expect(stateAt(menu.replace(monday, tortilla), monday)).toEqual({ kind: 'meal', mealId: tortilla, pinned: false });
  });

  it('Unfilled slot given a chosen meal', () => {
    const tortilla = MealId.generate();

    expect(stateAt(menu.replace(friday, tortilla), friday)).toEqual({ kind: 'meal', mealId: tortilla, pinned: false });
  });

  it('gives an empty slot a chosen meal, unpinned', () => {
    const tortilla = MealId.generate();

    expect(stateAt(menu.empty(friday).replace(friday, tortilla), friday)).toEqual({
      kind: 'meal',
      mealId: tortilla,
      pinned: false,
    });
  });

  it('rejects a meal already in another slot of the week', () => {
    expect(() => menu.replace(monday, pizza)).toThrow(MealTwiceInWeekError);
  });

  it('Meal cannot replace itself', () => {
    expect(() => menu.replace(monday, lentejas)).toThrow(MealTwiceInWeekError);
  });

  it('cannot replace a slot of another week', () => {
    expect(() => menu.replace(SlotRef.from('2026-12-28', 'lunch'), MealId.generate())).toThrow(SlotNotInWeekError);
  });

  it('leaves the original menu as it was', () => {
    menu.replace(monday, MealId.generate());

    expect(stateAt(menu, monday)).toEqual({ kind: 'meal', mealId: lentejas, pinned: false });
  });
});

describe('WeekMenu.mealAt', () => {
  const monday = SlotRef.from('2026-12-21', 'lunch');
  const lentejas = MealId.generate();
  const menu = WeekMenu.generate(week, new Map([[monday.key, lentejas]]));

  it('gives the meal of a slot, or nothing when it has none', () => {
    expect(menu.mealAt(monday)).toBe(lentejas);
    expect(menu.mealAt(SlotRef.from('2026-12-22', 'lunch'))).toBeUndefined();
  });

  it('cannot look at a slot of another week', () => {
    expect(() => menu.mealAt(SlotRef.from('2026-12-28', 'lunch'))).toThrow(SlotNotInWeekError);
  });
});

describe('WeekMenu.move', () => {
  const mondayLunch = SlotRef.from('2026-12-21', 'lunch');
  const thursdayDinner = SlotRef.from('2026-12-24', 'dinner');
  const saturdayDinner = SlotRef.from('2026-12-26', 'dinner');
  const fridayDinner = SlotRef.from('2026-12-25', 'dinner');
  const lentejas = MealId.generate();
  const tortilla = MealId.generate();
  const menu = WeekMenu.generate(
    week,
    new Map([
      [mondayLunch.key, lentejas],
      [thursdayDinner.key, tortilla],
    ]),
  ).empty(saturdayDinner);

  it('Two meals swapped with their pins', () => {
    const moved = menu.pin(mondayLunch).move(mondayLunch, thursdayDinner);

    expect(stateAt(moved, thursdayDinner)).toEqual({ kind: 'meal', mealId: lentejas, pinned: true });
    expect(stateAt(moved, mondayLunch)).toEqual({ kind: 'meal', mealId: tortilla, pinned: false });
  });

  it('Eating out moved to another day', () => {
    const moved = menu.move(thursdayDinner, saturdayDinner);

    expect(stateAt(moved, saturdayDinner)).toEqual({ kind: 'meal', mealId: tortilla, pinned: false });
    expect(stateAt(moved, thursdayDinner)).toEqual({ kind: 'empty' });
  });

  it('leaves an unfilled slot where a meal was moved from', () => {
    const moved = menu.move(mondayLunch, fridayDinner);

    expect(stateAt(moved, fridayDinner)).toEqual({ kind: 'meal', mealId: lentejas, pinned: false });
    expect(stateAt(moved, mondayLunch)).toEqual({ kind: 'unfilled' });
  });

  it('Slot without a meal cannot be moved', () => {
    expect(() => menu.move(saturdayDinner, thursdayDinner)).toThrow(SlotHasNoMealError);
    expect(() => menu.move(fridayDinner, thursdayDinner)).toThrow(SlotHasNoMealError);
  });

  it('keeps every meal in the week once', () => {
    const moved = menu.move(mondayLunch, thursdayDinner);

    expect(moved.mealIds()).toEqual(new Set([lentejas.value, tortilla.value]));
  });

  it('Meal cannot be moved to its own slot', () => {
    expect(() => menu.move(mondayLunch, mondayLunch)).toThrow(MoveToSameSlotError);
  });

  it('cannot move to or from a slot of another week', () => {
    const otherWeek = SlotRef.from('2026-12-28', 'lunch');

    expect(() => menu.move(mondayLunch, otherWeek)).toThrow(SlotNotInWeekError);
    expect(() => menu.move(otherWeek, mondayLunch)).toThrow(SlotNotInWeekError);
  });

  it('leaves the original menu as it was', () => {
    menu.move(mondayLunch, thursdayDinner);

    expect(stateAt(menu, mondayLunch)).toEqual({ kind: 'meal', mealId: lentejas, pinned: false });
  });
});

describe('WeekMenu.deriveEventSince', () => {
  const monday = SlotRef.from('2026-12-21', 'lunch');
  const thursday = SlotRef.from('2026-12-24', 'dinner');
  const friday = SlotRef.from('2026-12-25', 'dinner');
  const saturday = SlotRef.from('2026-12-26', 'dinner');
  const lentejas = MealId.generate();
  const tortilla = MealId.generate();
  const draft = WeekMenu.generate(week, new Map([[monday.key, lentejas]]));
  const confirmed = WeekMenu.generate(
    week,
    new Map([
      [monday.key, lentejas],
      [thursday.key, tortilla],
    ]),
  ).confirm();
  const slotOf = (event: { slots: { date: string; mealtime: string; mealId: string | null }[] }, ref: SlotRef) =>
    event.slots.find((slot) => slot.date === ref.date && slot.mealtime === ref.mealtime);

  it('Confirmation published with every slot', () => {
    const event = draft.empty(saturday).confirm().deriveEventSince(draft.empty(saturday));

    expect(event).toMatchObject({ type: 'MenuConfirmed', week: week.value });
    expect(event?.slots).toHaveLength(14);
    expect(slotOf(event!, monday)?.mealId).toBe(lentejas.value);
    expect(slotOf(event!, saturday)?.mealId).toBeNull();
  });

  it('Move in a confirmed menu published once', () => {
    const event = confirmed.move(monday, thursday).deriveEventSince(confirmed);

    expect(event).toMatchObject({ type: 'ConfirmedMenuChanged', week: week.value });
    expect(event?.slots).toHaveLength(14);
    expect(slotOf(event!, monday)?.mealId).toBe(tortilla.value);
    expect(slotOf(event!, thursday)?.mealId).toBe(lentejas.value);
  });

  it('Pin in a confirmed menu not published', () => {
    expect(confirmed.pin(monday).deriveEventSince(confirmed)).toBeUndefined();
  });

  it('Unfilled slot emptied in a confirmed menu not published', () => {
    expect(confirmed.empty(friday).deriveEventSince(confirmed)).toBeUndefined();
  });

  it('Change to a draft not published', () => {
    expect(draft.replace(monday, tortilla).deriveEventSince(draft)).toBeUndefined();
  });

  it.each([
    ['replaces a meal', (menu: WeekMenu) => menu.replace(monday, MealId.generate())],
    ['fills an unfilled slot', (menu: WeekMenu) => menu.fill(friday, MealId.generate())],
    ['empties a slot with a meal', (menu: WeekMenu) => menu.empty(monday)],
  ])('publishes a change of a confirmed menu that %s', (_, change) => {
    expect(change(confirmed).deriveEventSince(confirmed)?.type).toBe('ConfirmedMenuChanged');
  });

  it('publishes nothing when a confirmed menu is unchanged', () => {
    expect(confirmed.unpin(monday).deriveEventSince(confirmed)).toBeUndefined();
  });
});
