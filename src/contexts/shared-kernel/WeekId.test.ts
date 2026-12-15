import { describe, expect, it } from 'vitest';
import { InvalidDateError } from './InvalidDateError.ts';
import { InvalidWeekError } from './InvalidWeekError.ts';
import { WeekId } from './WeekId.ts';

describe('WeekId', () => {
  it('is the Monday of a week', () => {
    expect(WeekId.from('2026-12-14').value).toBe('2026-12-14');
  });

  it.each(['2026-12-15', '2026-12-20', 'monday', '2026-02-30', ''])('rejects "%s"', (value) => {
    expect(() => WeekId.from(value)).toThrow(InvalidWeekError);
  });

  it.each([
    ['2026-12-14', '2026-12-14'],
    ['2026-12-20', '2026-12-14'],
    ['2026-12-21', '2026-12-21'],
    ['2027-01-01', '2026-12-28'],
  ])('contains %s in the week of %s', (date, monday) => {
    expect(WeekId.containing(date).value).toBe(monday);
  });

  it.each(['2026-12-32', 'today'])('does not contain the invalid date "%s"', (date) => {
    expect(() => WeekId.containing(date)).toThrow(InvalidDateError);
  });

  it('has the week after it', () => {
    expect(WeekId.from('2026-12-28').next().value).toBe('2027-01-04');
  });

  it('lists its seven days across a year end', () => {
    expect(WeekId.from('2026-12-28').days()).toEqual([
      '2026-12-28',
      '2026-12-29',
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
      '2027-01-02',
      '2027-01-03',
    ]);
  });

  it('lists its seven days across a month end', () => {
    expect(WeekId.from('2026-11-30').days().slice(0, 2)).toEqual(['2026-11-30', '2026-12-01']);
  });

  it('compares by value', () => {
    expect(WeekId.from('2026-12-14').equals(WeekId.containing('2026-12-20'))).toBe(true);
    expect(WeekId.from('2026-12-14').equals(WeekId.from('2026-12-21'))).toBe(false);
  });
});
