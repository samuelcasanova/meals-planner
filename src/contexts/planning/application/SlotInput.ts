import { SlotRef } from '../../shared-kernel/SlotRef.ts';
import type { Mealtime } from '../../shared-kernel/Mealtime.ts';

export interface SlotInput {
  week: string;
  date: string;
  mealtime: Mealtime;
}

export const slotOf = ({ date, mealtime }: SlotInput): SlotRef => SlotRef.from(date, mealtime);
