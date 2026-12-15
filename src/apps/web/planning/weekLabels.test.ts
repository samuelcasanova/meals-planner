import { describe, expect, it } from 'vitest';
import { formatDayHeading, formatWeekRange } from './weekLabels.ts';

describe('formatWeekRange', () => {
  it('names the month once when the week stays in it', () => {
    expect(formatWeekRange('2026-12-14')).toBe('14 – 20 de diciembre');
  });

  it('names both months when the week crosses a month end', () => {
    expect(formatWeekRange('2026-12-28')).toBe('28 de diciembre – 3 de enero');
  });
});

describe('formatDayHeading', () => {
  it('gives the weekday and the day number', () => {
    expect(formatDayHeading('2026-12-21')).toBe('Lunes 21');
  });
});
