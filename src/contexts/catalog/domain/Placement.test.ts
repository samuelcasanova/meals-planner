import { describe, expect, it } from 'vitest';
import { InvalidPlacementError } from './InvalidPlacementError.ts';
import { MealtimeRequiredError } from './MealtimeRequiredError.ts';
import { Placement } from './Placement.ts';
import { WeekdayRequiredError } from './WeekdayRequiredError.ts';

const everyWeekday = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

const placement = (overrides: Partial<Parameters<typeof Placement.from>[0]> = {}) =>
  Placement.from({ mealtimes: ['lunch'], weekdays: ['monday'], season: [], repeatGap: 2, ...overrides });

describe('Placement', () => {
  it('defaults to both mealtimes, every weekday, all year and repeat gap 2', () => {
    expect(Placement.default()).toEqual(
      placement({ mealtimes: ['lunch', 'dinner'], weekdays: everyWeekday, season: [], repeatGap: 2 }),
    );
    expect(Placement.default().weekdays).toEqual(everyWeekday);
  });

  it('keeps mealtimes, weekdays and months in calendar order, each once', () => {
    const sorted = placement({
      mealtimes: ['dinner', 'lunch', 'dinner'],
      weekdays: ['sunday', 'monday', 'sunday'],
      season: [12, 1, 3, 1],
    });

    expect(sorted.mealtimes).toEqual(['lunch', 'dinner']);
    expect(sorted.weekdays).toEqual(['monday', 'sunday']);
    expect(sorted.season).toEqual([1, 3, 12]);
  });

  it('treats a season of every month as all year', () => {
    expect(placement({ season: [12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1] }).season).toEqual([]);
  });

  it.each([1, 8])('accepts repeat gap %i', (repeatGap) => {
    expect(placement({ repeatGap }).repeatGap).toBe(repeatGap);
  });

  it('requires a mealtime', () => {
    expect(() => placement({ mealtimes: [] })).toThrow(MealtimeRequiredError);
  });

  it('requires a weekday', () => {
    expect(() => placement({ weekdays: [] })).toThrow(WeekdayRequiredError);
  });

  it.each([
    ['repeat gap 0', { repeatGap: 0 }],
    ['repeat gap 9', { repeatGap: 9 }],
    ['repeat gap 1.5', { repeatGap: 1.5 }],
    ['month 13', { season: [13] }],
    ['month 0', { season: [0] }],
    ['an unknown mealtime', { mealtimes: ['breakfast'] }],
    ['an unknown weekday', { weekdays: ['lunes'] }],
  ])('rejects %s', (_, overrides) => {
    expect(() => placement(overrides)).toThrow(InvalidPlacementError);
  });
});
