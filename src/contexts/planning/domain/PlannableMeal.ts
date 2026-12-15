import type { MealId } from '../../shared-kernel/MealId.ts';
import type { Mealtime } from '../../shared-kernel/Mealtime.ts';
import type { SlotRef } from '../../shared-kernel/SlotRef.ts';
import type { Weekday } from '../../shared-kernel/Weekday.ts';

export interface PlannableMealDetails {
  id: MealId;
  active: boolean;
  mealtimes: readonly Mealtime[];
  weekdays: readonly Weekday[];
  season: readonly number[];
  repeatGap: number;
}

export class PlannableMeal {
  readonly id: MealId;
  readonly active: boolean;
  readonly repeatGap: number;
  private readonly mealtimes: readonly Mealtime[];
  private readonly weekdays: readonly Weekday[];
  private readonly season: readonly number[];

  private constructor(details: PlannableMealDetails) {
    this.id = details.id;
    this.active = details.active;
    this.repeatGap = details.repeatGap;
    this.mealtimes = details.mealtimes;
    this.weekdays = details.weekdays;
    this.season = details.season;
  }

  static from(details: PlannableMealDetails): PlannableMeal {
    return new PlannableMeal(details);
  }

  allows(slot: SlotRef): boolean {
    return (
      this.active &&
      this.mealtimes.includes(slot.mealtime) &&
      this.weekdays.includes(slot.weekday) &&
      (this.season.length === 0 || this.season.includes(slot.month))
    );
  }
}
