import { describe, expect, it } from 'vitest';
import { InvalidDateError } from './InvalidDateError.ts';
import { SlotRef } from './SlotRef.ts';

describe('SlotRef', () => {
  it('derives its week, weekday and month from the date', () => {
    const slot = SlotRef.from('2027-01-02', 'dinner');

    expect(slot.week.value).toBe('2026-12-28');
    expect(slot.weekday).toBe('saturday');
    expect(slot.month).toBe(1);
  });

  it('rejects an invalid date', () => {
    expect(() => SlotRef.from('2027-13-01', 'lunch')).toThrow(InvalidDateError);
  });

  it('is identified by date and mealtime', () => {
    expect(SlotRef.from('2026-12-21', 'lunch').key).toBe('2026-12-21 lunch');
    expect(SlotRef.from('2026-12-21', 'lunch').equals(SlotRef.from('2026-12-21', 'dinner'))).toBe(false);
  });

  it('lists the 14 slots of a week in calendar order', () => {
    const slots = SlotRef.allOf(SlotRef.from('2026-12-21', 'lunch').week);

    expect(slots).toHaveLength(14);
    expect(slots[0]!.key).toBe('2026-12-21 lunch');
    expect(slots[1]!.key).toBe('2026-12-21 dinner');
    expect(slots[13]!.key).toBe('2026-12-27 dinner');
  });
});
