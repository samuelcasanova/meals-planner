import { MealId } from '../../shared-kernel/MealId.ts';
import { SlotRef } from '../../shared-kernel/SlotRef.ts';
import { WeekId } from '../../shared-kernel/WeekId.ts';
import { SlotHasMealError } from './SlotHasMealError.ts';
import { SlotHasNoMealError } from './SlotHasNoMealError.ts';
import { SlotNotInWeekError } from './SlotNotInWeekError.ts';
import { InvalidWeekMenuError } from './InvalidWeekMenuError.ts';
import type { Assignment } from './MenuGenerator.ts';
import { MealTwiceInWeekError } from './MealTwiceInWeekError.ts';
import { MoveToSameSlotError } from './MoveToSameSlotError.ts';
import type { EventSlot, WeekMenuEvent } from './WeekMenuEvent.ts';
import { MenuAlreadyConfirmedError } from './MenuAlreadyConfirmedError.ts';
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

function chosenState(mealId: MealId | undefined): SlotState {
  return mealId === undefined ? { kind: 'unfilled' } : { kind: 'meal', mealId, pinned: false };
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
    const slots = SlotRef.allOf(week).map((ref) => ({ ref, state: chosenState(assignment.get(ref.key)) }));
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
    return this.withSlot(ref, () => chosenState(mealId));
  }

  replace(ref: SlotRef, mealId: MealId): WeekMenu {
    if (this.mealAt(ref)?.value === mealId.value) throw new MealTwiceInWeekError(mealId.value, this.week.value);
    return this.withSlot(ref, (state) => ({
      kind: 'meal',
      mealId,
      pinned: state.kind === 'meal' && state.pinned,
    }));
  }

  move(from: SlotRef, to: SlotRef): WeekMenu {
    const source = this.slotAt(from);
    const target = this.slotAt(to);
    if (source.state.kind !== 'meal') throw new SlotHasNoMealError(from.key);
    if (source === target) throw new MoveToSameSlotError(from.key);

    const slots = this.slots.map((slot) => {
      if (slot === source) return { ref: slot.ref, state: target.state };
      if (slot === target) return { ref: slot.ref, state: source.state };
      return slot;
    });
    return new WeekMenu(this.week, this.status, slots);
  }

  ensureCanFill(ref: SlotRef): void {
    if (this.slotAt(ref).state.kind === 'meal') throw new SlotHasMealError(ref.key);
  }

  mealAt(ref: SlotRef): MealId | undefined {
    const { state } = this.slotAt(ref);
    return state.kind === 'meal' ? state.mealId : undefined;
  }

  mealIds(): Set<string> {
    return new Set(this.slots.flatMap(({ state }) => (state.kind === 'meal' ? [state.mealId.value] : [])));
  }

  confirm(): WeekMenu {
    this.ensureNotConfirmed();
    return new WeekMenu(this.week, 'confirmed', this.slots);
  }

  regenerate(assignment: Assignment): WeekMenu {
    this.ensureNotConfirmed();
    const slots = this.slots.map(({ ref, state }) => ({
      ref,
      state: isRegenerated(state) ? chosenState(assignment.get(ref.key)) : state,
    }));
    return new WeekMenu(this.week, this.status, slots);
  }

  deriveEventSince(previous: WeekMenu): WeekMenuEvent | undefined {
    if (this.status !== 'confirmed') return undefined;
    if (previous.status === 'draft') return { type: 'MenuConfirmed', week: this.week.value, slots: this.eventSlots() };
    return this.holdsDifferentMealsThan(previous)
      ? { type: 'ConfirmedMenuChanged', week: this.week.value, slots: this.eventSlots() }
      : undefined;
  }

  slotsToGenerate(): SlotRef[] {
    return this.slots.filter(({ state }) => isRegenerated(state)).map(({ ref }) => ref);
  }

  pinnedMealIds(): Set<string> {
    return new Set(
      this.slots.flatMap(({ state }) => (state.kind === 'meal' && state.pinned ? [state.mealId.value] : [])),
    );
  }

  private eventSlots(): EventSlot[] {
    return this.slots.map(({ ref, state }) => ({
      date: ref.date,
      mealtime: ref.mealtime,
      mealId: state.kind === 'meal' ? state.mealId.value : null,
    }));
  }

  private holdsDifferentMealsThan(other: WeekMenu): boolean {
    const before = other.eventSlots();
    return this.eventSlots().some((slot, index) => slot.mealId !== before[index]!.mealId);
  }

  private ensureNotConfirmed(): void {
    if (this.status === 'confirmed') throw new MenuAlreadyConfirmedError(this.week.value);
  }

  private slotAt(ref: SlotRef): Slot {
    const slot = this.slots.find((candidate) => candidate.ref.equals(ref));
    if (slot === undefined) throw new SlotNotInWeekError(ref.key, this.week.value);
    return slot;
  }

  private withSlot(ref: SlotRef, change: (state: SlotState) => SlotState): WeekMenu {
    const target = this.slotAt(ref);
    const slots = this.slots.map((slot) => (slot === target ? { ref, state: change(slot.state) } : slot));
    return new WeekMenu(this.week, this.status, slots);
  }
}

function isRegenerated(state: SlotState): boolean {
  return state.kind === 'unfilled' || (state.kind === 'meal' && !state.pinned);
}
