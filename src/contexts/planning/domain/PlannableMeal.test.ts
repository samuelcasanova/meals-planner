import { describe, expect, it } from 'vitest';
import { MealId } from '../../shared-kernel/MealId.ts';
import { mealtimeValues } from '../../shared-kernel/Mealtime.ts';
import { SlotRef } from '../../shared-kernel/SlotRef.ts';
import { weekdayValues } from '../../shared-kernel/Weekday.ts';
import { WeekId } from '../../shared-kernel/WeekId.ts';
import { PlannableMeal, type PlannableMealDetails } from './PlannableMeal.ts';

function meal(overrides: Partial<PlannableMealDetails> = {}): PlannableMeal {
  return PlannableMeal.from({
    id: MealId.generate(),
    active: true,
    mealtimes: [...mealtimeValues],
    weekdays: [...weekdayValues],
    season: [],
    repeatGap: 1,
    fixed: false,
    ...overrides,
  });
}

const mondayLunch = SlotRef.from('2026-12-21', 'lunch');
const neverServed = undefined;

describe('PlannableMeal rule warnings', () => {
  it('has no warning where it fits', () => {
    expect(meal().findWarnings(mondayLunch, neverServed)).toEqual([]);
  });

  it('warns about the mealtime', () => {
    expect(meal({ mealtimes: ['dinner'] }).findWarnings(mondayLunch, neverServed)).toEqual(['mealtime']);
  });

  it('warns about the weekday', () => {
    expect(meal({ weekdays: ['tuesday'] }).findWarnings(mondayLunch, neverServed)).toEqual(['weekday']);
  });

  it('warns about the season of the slot date', () => {
    expect(meal({ season: [1] }).findWarnings(mondayLunch, neverServed)).toEqual(['season']);
    expect(meal({ season: [12] }).findWarnings(mondayLunch, neverServed)).toEqual([]);
  });

  it('warns about the repeat gap when served too recently', () => {
    const lentejas = meal({ repeatGap: 2 });

    expect(lentejas.findWarnings(mondayLunch, WeekId.from('2026-12-14'))).toEqual(['repeat-gap']);
    expect(lentejas.findWarnings(mondayLunch, WeekId.from('2026-12-07'))).toEqual([]);
  });

  it('gives one warning for each broken rule', () => {
    const cocido = meal({ mealtimes: ['dinner'], weekdays: ['tuesday'], season: [1], repeatGap: 3, fixed: false });

    expect(cocido.findWarnings(mondayLunch, WeekId.from('2026-12-14'))).toEqual([
      'mealtime',
      'weekday',
      'season',
      'repeat-gap',
    ]);
  });

  it('gives no warning to an inactive meal', () => {
    expect(meal({ active: false, mealtimes: ['dinner'] }).findWarnings(mondayLunch, neverServed)).toEqual([]);
  });
});

describe('PlannableMeal fits', () => {
  it('fits when it is active and breaks no rule', () => {
    expect(meal().fits(mondayLunch, neverServed)).toBe(true);
  });

  it('does not fit when inactive', () => {
    expect(meal({ active: false }).fits(mondayLunch, neverServed)).toBe(false);
  });

  it('does not fit when it breaks a rule', () => {
    expect(meal({ mealtimes: ['dinner'] }).fits(mondayLunch, neverServed)).toBe(false);
  });
});
