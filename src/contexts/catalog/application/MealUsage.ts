export type MealUse = 'served' | 'open-week';

export interface MealUsage {
  findUse(mealId: string): Promise<MealUse | undefined>;
}
