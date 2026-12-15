import { describe, expect, it } from 'vitest';
import { MealId } from '../../shared-kernel/MealId.ts';
import { WeekId } from '../../shared-kernel/WeekId.ts';
import { MealTwiceInWeekError } from './MealTwiceInWeekError.ts';
import { InvalidWeekMenuError } from './InvalidWeekMenuError.ts';
import { WeekMenu } from './WeekMenu.ts';

const week = WeekId.from('2026-12-21');

describe('WeekMenu.generate', () => {
  it('is a draft with the 14 slots of its week', () => {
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

    expect(() => WeekMenu.from({ week: week.value, status: 'confirmed', slots })).toThrow(InvalidWeekMenuError);
  });
});
