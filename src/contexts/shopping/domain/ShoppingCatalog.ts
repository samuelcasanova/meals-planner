import type { IngredientId } from '../../shared-kernel/IngredientId.ts';
import type { MealId } from '../../shared-kernel/MealId.ts';

export interface CatalogMeal {
  id: MealId;
  name: string;
  ingredientIds: readonly IngredientId[];
}

export interface CatalogIngredient {
  id: IngredientId;
  name: string;
}

export interface ShoppingCatalog {
  listMeals(): Promise<CatalogMeal[]>;
  listIngredients(): Promise<CatalogIngredient[]>;
}
