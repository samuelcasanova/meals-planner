import { describe, expect, it } from 'vitest';
import { MealId } from '../../shared-kernel/MealId.ts';
import { WeekId } from '../../shared-kernel/WeekId.ts';
import { MealTwiceInWeekError } from './MealTwiceInWeekError.ts';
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
