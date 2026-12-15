import { InvalidDateError } from './InvalidDateError.ts';
import { InvalidWeekError } from './InvalidWeekError.ts';
import { weekdayValues, type Weekday } from './Weekday.ts';

const isoDate = /^\d{4}-\d{2}-\d{2}$/;
const dayInMilliseconds = 24 * 60 * 60 * 1000;

function parse(value: string): Date | undefined {
  if (!isoDate.test(value)) return undefined;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? undefined : date;
}

function dateOf(value: string): Date {
  const date = parse(value);
  if (date === undefined) throw new InvalidDateError(value);
  return date;
}

function plusDays(value: string, days: number): string {
  return new Date(dateOf(value).getTime() + days * dayInMilliseconds).toISOString().slice(0, 10);
}

export function weekdayOf(date: string): Weekday {
  return weekdayValues[(dateOf(date).getUTCDay() + 6) % 7]!;
}

export function monthOf(date: string): number {
  return dateOf(date).getUTCMonth() + 1;
}

export class WeekId {
  readonly value: string;

  private constructor(value: string) {
    this.value = value;
  }

  static from(value: string): WeekId {
    if (parse(value) === undefined || weekdayOf(value) !== 'monday') throw new InvalidWeekError(value);
    return new WeekId(value);
  }

  static containing(date: string): WeekId {
    return new WeekId(plusDays(date, -weekdayValues.indexOf(weekdayOf(date))));
  }

  next(): WeekId {
    return new WeekId(plusDays(this.value, 7));
  }

  days(): string[] {
    return weekdayValues.map((_, index) => plusDays(this.value, index));
  }

  weeksFrom(earlier: WeekId): number {
    return (dateOf(this.value).getTime() - dateOf(earlier.value).getTime()) / (7 * dayInMilliseconds);
  }

  equals(other: WeekId): boolean {
    return this.value === other.value;
  }
}
