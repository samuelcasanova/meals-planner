import type { ListIngredients } from '../../catalog/application/ListIngredients.ts';
import type { ListMeals } from '../../catalog/application/ListMeals.ts';
import { IngredientId } from '../../shared-kernel/IngredientId.ts';
import { MealId } from '../../shared-kernel/MealId.ts';
import type { CatalogIngredient, CatalogMeal, ShoppingCatalog } from '../domain/ShoppingCatalog.ts';

export class CatalogShoppingCatalog implements ShoppingCatalog {
  private readonly meals: ListMeals;
  private readonly ingredients: ListIngredients;

  constructor(meals: ListMeals, ingredients: ListIngredients) {
    this.meals = meals;
    this.ingredients = ingredients;
  }

  async listMeals(): Promise<CatalogMeal[]> {
    return (await this.meals.run()).map(({ id, name, ingredients }) => ({
      id: MealId.from(id),
      name,
      ingredientIds: ingredients.map((ingredient) => IngredientId.from(ingredient.id)),
    }));
  }

  async listIngredients(): Promise<CatalogIngredient[]> {
    return (await this.ingredients.run()).map(({ id, name }) => ({ id: IngredientId.from(id), name }));
  }
}
