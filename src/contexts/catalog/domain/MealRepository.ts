import type { Meal } from './Meal.ts';

export interface MealRepository {
  /** Inserts or updates by id; throws `MealNameAlreadyInCatalogError` if another meal has the same name key. */
  save(meal: Meal): Promise<void>;
  findAll(): Promise<Meal[]>;
}
