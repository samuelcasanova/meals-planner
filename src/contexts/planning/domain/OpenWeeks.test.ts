import { describe, expect, it } from 'vitest';
import { WeekId } from '../../shared-kernel/WeekId.ts';
import type { Clock } from './Clock.ts';
import { OpenWeeks } from './OpenWeeks.ts';

const clockOn = (date: string): Clock => ({ today: () => date });

describe('OpenWeeks', () => {
  const sunday = OpenWeeks.at(clockOn('2026-12-20'));

  it('has the week containing today as current and the one after as next', () => {
    expect(sunday.current.value).toBe('2026-12-14');
    expect(sunday.next.value).toBe('2026-12-21');
  });

  it('moves to the next week on Monday', () => {
    const monday = OpenWeeks.at(clockOn('2026-12-21'));

    expect(monday.current.value).toBe('2026-12-21');
    expect(monday.next.value).toBe('2026-12-28');
  });

  it('opens the current and the next week only', () => {
    expect(sunday.isOpen(WeekId.from('2026-12-14'))).toBe(true);
    expect(sunday.isOpen(WeekId.from('2026-12-21'))).toBe(true);
    expect(sunday.isOpen(WeekId.from('2026-12-07'))).toBe(false);
    expect(sunday.isOpen(WeekId.from('2026-12-28'))).toBe(false);
  });
});
