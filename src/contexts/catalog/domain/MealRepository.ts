import type { Meal } from './Meal.ts';

export interface MealRepository {
  save(meal: Meal): Promise<void>;
  existsWithNameKey(nameKey: string): Promise<boolean>;
  findAll(): Promise<Meal[]>;
}
