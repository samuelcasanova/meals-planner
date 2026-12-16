import { describe, expect, it } from 'vitest';
import { FixedMealNeedsOneSlotError } from './FixedMealNeedsOneSlotError.ts';
import { InvalidPlacementError } from './InvalidPlacementError.ts';
import { MealtimeRequiredError } from './MealtimeRequiredError.ts';
import { Placement } from './Placement.ts';
import { WeekdayRequiredError } from './WeekdayRequiredError.ts';

const everyWeekday = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

const placement = (overrides: Partial<Parameters<typeof Placement.from>[0]> = {}) =>
  Placement.from({ mealtimes: ['lunch'], weekdays: ['monday'], season: [], repeatGap: 2, fixed: false, ...overrides });

describe('Placement', () => {
  it('defaults to both mealtimes, every weekday, all year, repeat gap 2 and not fixed', () => {
    expect(Placement.default()).toEqual(
      placement({ mealtimes: ['lunch', 'dinner'], weekdays: everyWeekday, season: [], repeatGap: 2 }),
    );
    expect(Placement.default().weekdays).toEqual(everyWeekday);
    expect(Placement.default().fixed).toBe(false);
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

  it.each([
    ['Fixed meal with two weekdays', { weekdays: ['friday', 'sunday'] }],
    ['Fixed meal with both mealtimes', { mealtimes: ['lunch', 'dinner'], weekdays: ['sunday'] }],
  ])('%s', (_, overrides) => {
    expect(() => placement({ fixed: true, ...overrides })).toThrow(FixedMealNeedsOneSlotError);
  });

  it('Fixed meal can repeat every week', () => {
    expect(placement({ fixed: true, repeatGap: 2 }).repeatGap).toBe(1);
  });

  it('ignores the repeat gap given for a fixed meal, even one out of range', () => {
    expect(placement({ fixed: true, repeatGap: 9 }).repeatGap).toBe(1);
  });

  it.each([
    [{ mealtimes: [] }, MealtimeRequiredError],
    [{ weekdays: [] }, WeekdayRequiredError],
  ])('asks a fixed meal for the missing part of its slot %o', (overrides, error) => {
    expect(() => placement({ fixed: true, ...overrides })).toThrow(error);
  });

  const fridayDinner = { fixed: true, mealtimes: ['dinner'], weekdays: ['friday'] };

  it('has the same fixed slot as another fixed to the same weekday and mealtime', () => {
    expect(placement(fridayDinner).hasSameFixedSlotAs(placement({ ...fridayDinner, season: [1] }))).toBe(true);
  });

  it.each([
    ['another weekday', { weekdays: ['sunday'] }],
    ['another mealtime', { mealtimes: ['lunch'] }],
    ['the same slot without being fixed', { fixed: false }],
  ])('has not the same fixed slot as one with %s', (_, overrides) => {
    const other = placement({ ...fridayDinner, ...overrides });

    expect(placement(fridayDinner).hasSameFixedSlotAs(other)).toBe(false);
    expect(other.hasSameFixedSlotAs(placement(fridayDinner))).toBe(false);
  });
});
