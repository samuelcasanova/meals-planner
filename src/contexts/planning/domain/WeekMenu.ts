import { MealId } from '../../shared-kernel/MealId.ts';
import { SlotRef } from '../../shared-kernel/SlotRef.ts';
import { WeekId } from '../../shared-kernel/WeekId.ts';
import { InvalidWeekMenuError } from './InvalidWeekMenuError.ts';
import type { Assignment } from './MenuGenerator.ts';
import { MealTwiceInWeekError } from './MealTwiceInWeekError.ts';

export type SlotState = { kind: 'meal'; mealId: MealId; pinned: boolean } | { kind: 'empty' } | { kind: 'unfilled' };

export interface Slot {
  ref: SlotRef;
  state: SlotState;
}

export type MenuStatus = 'draft';

export interface StoredSlot {
  date: string;
  mealtime: string;
  mealId: string | null;
  pinned: boolean;
  empty: boolean;
}

function toSlot(ref: SlotRef, stored: StoredSlot): Slot {
  if (stored.mealId !== null) {
    return { ref, state: { kind: 'meal', mealId: MealId.from(stored.mealId), pinned: stored.pinned } };
  }
  return { ref, state: { kind: stored.empty ? 'empty' : 'unfilled' } };
}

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

  static from(stored: { week: string; status: string; slots: readonly StoredSlot[] }): WeekMenu {
    if (stored.status !== 'draft') throw new InvalidWeekMenuError(`unknown status "${stored.status}"`);
    const week = WeekId.from(stored.week);
    const byKey = new Map(stored.slots.map((slot) => [`${slot.date} ${slot.mealtime}`, slot]));
    const slots = SlotRef.allOf(week).map((ref) => {
      const slot = byKey.get(ref.key);
      if (slot === undefined) throw new InvalidWeekMenuError(`slot ${ref.key} is missing`);
      return toSlot(ref, slot);
    });
    if (byKey.size !== slots.length) throw new InvalidWeekMenuError('it has slots outside its week');
    return new WeekMenu(week, 'draft', slots);
  }

  static generate(week: WeekId, assignment: Assignment): WeekMenu {
    const slots = SlotRef.allOf(week).map((ref): Slot => {
      const mealId = assignment.get(ref.key);
      return { ref, state: mealId === undefined ? { kind: 'unfilled' } : { kind: 'meal', mealId, pinned: false } };
    });
    return new WeekMenu(week, 'draft', slots);
  }
}
