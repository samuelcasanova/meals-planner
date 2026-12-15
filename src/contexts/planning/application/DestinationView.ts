import type { Mealtime } from '../../shared-kernel/Mealtime.ts';
import type { RuleWarning } from '../domain/RuleWarning.ts';
import type { SlotView } from './WeekMenuView.ts';

export interface DestinationView {
  date: string;
  mealtime: Mealtime;
  state: SlotView['state'];
  meal: SlotView['meal'];
  movedWarnings: RuleWarning[];
  swappedWarnings: RuleWarning[];
}
