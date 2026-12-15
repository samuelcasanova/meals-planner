import type { IngredientId } from '../../shared-kernel/IngredientId.ts';
import type { MealId } from '../../shared-kernel/MealId.ts';
import type { Meal } from './Meal.ts';

export interface MealRepository {
  save(meal: Meal): Promise<void>;
  remove(id: MealId): Promise<void>;
  findById(id: MealId): Promise<Meal | undefined>;
  findAll(): Promise<Meal[]>;
  isNameTakenByAnotherMeal(meal: Meal): Promise<boolean>;
  isIngredientListed(id: IngredientId): Promise<boolean>;
}
