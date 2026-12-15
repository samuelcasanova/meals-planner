import { describe, expect, it } from 'vitest';
import { formatDayHeading, formatRuleWarning, formatWeekRange } from './weekLabels.ts';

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

describe('formatRuleWarning', () => {
  const thursdayDinner = { date: '2026-12-24', mealtime: 'dinner' } as const;
  const sundayLunch = { date: '2026-12-27', mealtime: 'lunch' } as const;

  it('names the mealtime', () => {
    expect(formatRuleWarning('mealtime', thursdayDinner)).toBe('No suele ir en cenas');
    expect(formatRuleWarning('mealtime', sundayLunch)).toBe('No suele ir en comidas');
  });

  it('names the weekday in the plural', () => {
    expect(formatRuleWarning('weekday', thursdayDinner)).toBe('No suele ir los jueves');
    expect(formatRuleWarning('weekday', sundayLunch)).toBe('No suele ir los domingos');
  });

  it('says the season and the repeat gap', () => {
    expect(formatRuleWarning('season', thursdayDinner)).toBe('Fuera de temporada');
    expect(formatRuleWarning('repeat-gap', thursdayDinner)).toBe('Aún no toca repetirlo');
  });
});
