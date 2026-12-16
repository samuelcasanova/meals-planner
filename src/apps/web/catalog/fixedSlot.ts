import type { Placement } from '../../contracts/meals.ts';
import { mealtimeLabels } from '../shared/mealtimes.ts';
import { weekdayLabels } from './calendarLabels.ts';

export interface FixedSlot {
  weekday: Placement['weekdays'][number];
  mealtime: Placement['mealtimes'][number];
}

export function fixedSlotOf({ fixed, weekdays, mealtimes }: Placement): FixedSlot | undefined {
  const [weekday] = weekdays;
  const [mealtime] = mealtimes;
  return fixed && weekday && mealtime ? { weekday, mealtime } : undefined;
}

export const describeSlot = ({ weekday, mealtime }: FixedSlot): string =>
  `${weekdayLabels[weekday].full}, ${mealtimeLabels[mealtime].toLowerCase()}`;
