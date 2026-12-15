import { MealId } from '../../shared-kernel/MealId.ts';
import { SlotRef } from '../../shared-kernel/SlotRef.ts';
import { WeekId } from '../../shared-kernel/WeekId.ts';
import { SlotHasMealError } from './SlotHasMealError.ts';
import { SlotHasNoMealError } from './SlotHasNoMealError.ts';
import { SlotNotInWeekError } from './SlotNotInWeekError.ts';
import { InvalidWeekMenuError } from './InvalidWeekMenuError.ts';
import type { Assignment } from './MenuGenerator.ts';
import { MealTwiceInWeekError } from './MealTwiceInWeekError.ts';
import { menuStatusValues, type MenuStatus } from './MenuStatus.ts';

export type SlotState = { kind: 'meal'; mealId: MealId; pinned: boolean } | { kind: 'empty' } | { kind: 'unfilled' };

export interface Slot {
  ref: SlotRef;
  state: SlotState;
}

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
    const status = menuStatusValues.find((value) => value === stored.status);
    if (status === undefined) throw new InvalidWeekMenuError(`unknown status "${stored.status}"`);
    const week = WeekId.from(stored.week);
    const byKey = new Map(stored.slots.map((slot) => [`${slot.date} ${slot.mealtime}`, slot]));
    const slots = SlotRef.allOf(week).map((ref) => {
      const slot = byKey.get(ref.key);
      if (slot === undefined) throw new InvalidWeekMenuError(`slot ${ref.key} is missing`);
      return toSlot(ref, slot);
    });
    if (byKey.size !== slots.length) throw new InvalidWeekMenuError('it has slots outside its week');
    return new WeekMenu(week, status, slots);
  }

  static generate(week: WeekId, assignment: Assignment): WeekMenu {
    const slots = SlotRef.allOf(week).map((ref): Slot => {
      const mealId = assignment.get(ref.key);
      return { ref, state: mealId === undefined ? { kind: 'unfilled' } : { kind: 'meal', mealId, pinned: false } };
    });
    return new WeekMenu(week, 'draft', slots);
  }

  pin(ref: SlotRef): WeekMenu {
    return this.withSlot(ref, (state) => {
      if (state.kind !== 'meal') throw new SlotHasNoMealError(ref.key);
      return { ...state, pinned: true };
    });
  }

  unpin(ref: SlotRef): WeekMenu {
    return this.withSlot(ref, (state) => (state.kind === 'meal' ? { ...state, pinned: false } : state));
  }

  empty(ref: SlotRef): WeekMenu {
    return this.withSlot(ref, () => ({ kind: 'empty' }));
  }

  fill(ref: SlotRef, mealId: MealId): WeekMenu {
    this.ensureCanFill(ref);
    return this.withSlot(ref, () => ({ kind: 'meal', mealId, pinned: false }));
  }

  ensureCanFill(ref: SlotRef): void {
    const slot = this.slots.find((candidate) => candidate.ref.equals(ref));
    if (slot === undefined) throw new SlotNotInWeekError(ref.key, this.week.value);
    if (slot.state.kind === 'meal') throw new SlotHasMealError(ref.key);
  }

  mealIds(): Set<string> {
    return new Set(this.slots.flatMap(({ state }) => (state.kind === 'meal' ? [state.mealId.value] : [])));
  }

  regenerate(assignment: Assignment): WeekMenu {
    const slots = this.slots.map((slot): Slot => {
      if (!isRegenerated(slot.state)) return slot;
      const mealId = assignment.get(slot.ref.key);
      return {
        ref: slot.ref,
        state: mealId === undefined ? { kind: 'unfilled' } : { kind: 'meal', mealId, pinned: false },
      };
    });
    return new WeekMenu(this.week, this.status, slots);
  }

  slotsToGenerate(): SlotRef[] {
    return this.slots.filter(({ state }) => isRegenerated(state)).map(({ ref }) => ref);
  }

  pinnedMealIds(): Set<string> {
    return new Set(
      this.slots.flatMap(({ state }) => (state.kind === 'meal' && state.pinned ? [state.mealId.value] : [])),
    );
  }

  private withSlot(ref: SlotRef, change: (state: SlotState) => SlotState): WeekMenu {
    if (!this.slots.some((slot) => slot.ref.equals(ref))) throw new SlotNotInWeekError(ref.key, this.week.value);
    const slots = this.slots.map((slot) => (slot.ref.equals(ref) ? { ref, state: change(slot.state) } : slot));
    return new WeekMenu(this.week, this.status, slots);
  }
}

function isRegenerated(state: SlotState): boolean {
  return state.kind === 'unfilled' || (state.kind === 'meal' && !state.pinned);
}
