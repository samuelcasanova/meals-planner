import { mealtimeValues, type Mealtime } from './Mealtime.ts';
import type { Weekday } from './Weekday.ts';
import { monthOf, weekdayOf, WeekId } from './WeekId.ts';

export class SlotRef {
  readonly date: string;
  readonly mealtime: Mealtime;
  readonly week: WeekId;
  readonly weekday: Weekday;
  readonly month: number;

  private constructor(date: string, mealtime: Mealtime) {
    this.date = date;
    this.mealtime = mealtime;
    this.week = WeekId.containing(date);
    this.weekday = weekdayOf(date);
    this.month = monthOf(date);
  }

  static from(date: string, mealtime: Mealtime): SlotRef {
    return new SlotRef(date, mealtime);
  }

  static allOf(week: WeekId): SlotRef[] {
    return week.days().flatMap((date) => mealtimeValues.map((mealtime) => new SlotRef(date, mealtime)));
  }

  get key(): string {
    return `${this.date} ${this.mealtime}`;
  }

  equals(other: SlotRef): boolean {
    return this.key === other.key;
  }
}
