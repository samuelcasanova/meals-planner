import type { MealUse, MealUsage } from '../../catalog/application/MealUsage.ts';
import type { FindMealUse } from '../application/FindMealUse.ts';

export class PlanningMealUsage implements MealUsage {
  private readonly findMealUse: FindMealUse;

  constructor(findMealUse: FindMealUse) {
    this.findMealUse = findMealUse;
  }

  findUse(mealId: string): Promise<MealUse | undefined> {
    return this.findMealUse.run({ mealId });
  }
}
