import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SystemClock } from './SystemClock.ts';

describe('SystemClock', () => {
  beforeEach(() => {
    vi.stubEnv('TZ', 'Europe/Madrid');
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  it.each([
    ['2026-12-20T22:59:00Z', '2026-12-20'],
    ['2026-12-20T23:30:00Z', '2026-12-21'],
    ['2026-12-31T23:30:00Z', '2027-01-01'],
  ])('gives the local date at %s', (instant, date) => {
    vi.setSystemTime(new Date(instant));

    expect(new SystemClock().today()).toBe(date);
  });
});
