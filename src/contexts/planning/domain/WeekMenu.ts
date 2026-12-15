import type { MealId } from '../../shared-kernel/MealId.ts';
import { SlotRef } from '../../shared-kernel/SlotRef.ts';
import type { WeekId } from '../../shared-kernel/WeekId.ts';
import type { Assignment } from './MenuGenerator.ts';
import { MealTwiceInWeekError } from './MealTwiceInWeekError.ts';

export type SlotState = { kind: 'meal'; mealId: MealId; pinned: boolean } | { kind: 'empty' } | { kind: 'unfilled' };

export interface Slot {
  ref: SlotRef;
  state: SlotState;
}

export type MenuStatus = 'draft';

function ensureNoMealTwice(week: WeekId, slots: readonly Slot[]): void {
  const seen = new Set<string>();
  for (const { state } of slots) {
    if (state.kind !== 'meal') continue;
    if (seen.has(state.mealId.value)) throw new MealTwiceInWeekError(state.mealId.value, week.value);
    seen.add(state.mealId.value);
  }
}

export class WeekMenu {
  readonly week: WeekId;
  readonly status: MenuStatus;
  readonly slots: readonly Slot[];

  private constructor(week: WeekId, status: MenuStatus, slots: readonly Slot[]) {
    ensureNoMealTwice(week, slots);
    this.week = week;
    this.status = status;
    this.slots = slots;
  }

  static generate(week: WeekId, assignment: Assignment): WeekMenu {
    const slots = SlotRef.allOf(week).map((ref): Slot => {
      const mealId = assignment.get(ref.key);
      return { ref, state: mealId === undefined ? { kind: 'unfilled' } : { kind: 'meal', mealId, pinned: false } };
    });
    return new WeekMenu(week, 'draft', slots);
  }
}
