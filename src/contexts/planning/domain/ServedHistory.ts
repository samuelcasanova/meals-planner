import type { MealId } from '../../shared-kernel/MealId.ts';
import type { WeekId } from '../../shared-kernel/WeekId.ts';

export interface ServedHistory {
  lastServedBefore(week: WeekId): Promise<ReadonlyMap<string, WeekId>>;
  isServed(mealId: MealId): Promise<boolean>;
}
