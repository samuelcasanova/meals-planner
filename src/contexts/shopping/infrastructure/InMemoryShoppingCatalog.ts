import { IngredientId } from '../../shared-kernel/IngredientId.ts';
import { MealId } from '../../shared-kernel/MealId.ts';
import type { CatalogIngredient, CatalogMeal, ShoppingCatalog } from '../domain/ShoppingCatalog.ts';

export class InMemoryShoppingCatalog implements ShoppingCatalog {
  private readonly ingredientsByMeal: Map<string, readonly string[]>;

  constructor(ingredientsByMeal: Record<string, readonly string[]>) {
    this.ingredientsByMeal = new Map(Object.entries(ingredientsByMeal));
  }

  editMeal(name: string, ingredients: readonly string[]): void {
    this.ingredientsByMeal.set(name, ingredients);
  }

  async listMeals(): Promise<CatalogMeal[]> {
    return [...this.ingredientsByMeal].map(([name, ingredients]) => ({
      id: MealId.from(name),
      name,
      ingredientIds: ingredients.map(IngredientId.from),
    }));
  }

  async listIngredients(): Promise<CatalogIngredient[]> {
    const names = new Set([...this.ingredientsByMeal.values()].flat());
    return [...names].sort().map((name) => ({ id: IngredientId.from(name), name }));
  }
}
