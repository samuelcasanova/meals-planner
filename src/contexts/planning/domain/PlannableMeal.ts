import type { MealId } from '../../shared-kernel/MealId.ts';
import type { Mealtime } from '../../shared-kernel/Mealtime.ts';
import type { SlotRef } from '../../shared-kernel/SlotRef.ts';
import type { Weekday } from '../../shared-kernel/Weekday.ts';
import type { WeekId } from '../../shared-kernel/WeekId.ts';
import type { RuleWarning } from './RuleWarning.ts';

export interface PlannableMealDetails {
  id: MealId;
  active: boolean;
  mealtimes: readonly Mealtime[];
  weekdays: readonly Weekday[];
  season: readonly number[];
  repeatGap: number;
  fixed: boolean;
}

export class PlannableMeal {
  readonly id: MealId;
  readonly active: boolean;
  readonly repeatGap: number;
  readonly fixed: boolean;
  private readonly mealtimes: readonly Mealtime[];
  private readonly weekdays: readonly Weekday[];
  private readonly season: readonly number[];

  private constructor(details: PlannableMealDetails) {
    this.id = details.id;
    this.active = details.active;
    this.repeatGap = details.repeatGap;
    this.fixed = details.fixed;
    this.mealtimes = details.mealtimes;
    this.weekdays = details.weekdays;
    this.season = details.season;
  }

  static from(details: PlannableMealDetails): PlannableMeal {
    return new PlannableMeal(details);
  }

  findWarnings(slot: SlotRef, lastServed: WeekId | undefined): RuleWarning[] {
    if (!this.active) return [];
    const broken: [RuleWarning, boolean][] = [
      ['mealtime', !this.mealtimes.includes(slot.mealtime)],
      ['weekday', !this.weekdays.includes(slot.weekday)],
      ['season', this.season.length > 0 && !this.season.includes(slot.month)],
      ['repeat-gap', lastServed !== undefined && slot.week.weeksFrom(lastServed) < this.repeatGap],
    ];
    return broken.filter(([, isBroken]) => isBroken).map(([warning]) => warning);
  }

  fits(slot: SlotRef, lastServed: WeekId | undefined): boolean {
    return this.active && this.findWarnings(slot, lastServed).length === 0;
  }
}
