import type { Ingredient } from '../domain/Ingredient.ts';

export interface IngredientView {
  id: string;
  name: string;
}

export function toIngredientView(ingredient: Ingredient): IngredientView {
  return { id: ingredient.id.value, name: ingredient.name.value };
}
