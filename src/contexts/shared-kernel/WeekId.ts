import { InvalidDateError } from './InvalidDateError.ts';
import { InvalidWeekError } from './InvalidWeekError.ts';
import type { Weekday } from './Weekday.ts';
import { weekdayValues } from './Weekday.ts';

const isoDate = /^\d{4}-\d{2}-\d{2}$/;
const dayInMilliseconds = 24 * 60 * 60 * 1000;

function parse(value: string): Date | undefined {
  if (!isoDate.test(value)) return undefined;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? undefined : date;
}

function format(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function plusDays(value: string, days: number): string {
  return format(new Date(parse(value)!.getTime() + days * dayInMilliseconds));
}

export function weekdayOf(date: string): Weekday {
  const parsed = parse(date);
  if (parsed === undefined) throw new InvalidDateError(date);
  return weekdayValues[(parsed.getUTCDay() + 6) % 7]!;
}

export function monthOf(date: string): number {
  const parsed = parse(date);
  if (parsed === undefined) throw new InvalidDateError(date);
  return parsed.getUTCMonth() + 1;
}

export class WeekId {
  readonly value: string;

  private constructor(value: string) {
    this.value = value;
  }

  static from(value: string): WeekId {
    const date = parse(value);
    if (date === undefined || weekdayOf(value) !== 'monday') throw new InvalidWeekError(value);
    return new WeekId(value);
  }

  static containing(date: string): WeekId {
    const monday = plusDays(date, -weekdayValues.indexOf(weekdayOf(date)));
    return new WeekId(monday);
  }

  next(): WeekId {
    return new WeekId(plusDays(this.value, 7));
  }

  days(): string[] {
    return weekdayValues.map((_, index) => plusDays(this.value, index));
  }

  weeksFrom(earlier: WeekId): number {
    return Math.round((parse(this.value)!.getTime() - parse(earlier.value)!.getTime()) / (7 * dayInMilliseconds));
  }

  equals(other: WeekId): boolean {
    return this.value === other.value;
  }
}
