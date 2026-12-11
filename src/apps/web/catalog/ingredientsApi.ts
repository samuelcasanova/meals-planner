import {
  ingredientErrorSchema,
  ingredientsSchema,
  type AddIngredientRequest,
  type Ingredient,
} from '../../contracts/ingredients.ts';
import { IngredientRejectedError } from './IngredientRejectedError.ts';

export const ingredientsQueryKey = ['ingredients'];

export async function fetchIngredients(): Promise<Ingredient[]> {
  const response = await fetch('/api/ingredients');
  if (!response.ok) throw new Error(`GET /api/ingredients answered ${response.status}`);
  return ingredientsSchema.parse(await response.json());
}

export async function addIngredient(ingredient: AddIngredientRequest): Promise<void> {
  const response = await fetch('/api/ingredients', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(ingredient),
  });
  if (response.ok) return;

  const error = ingredientErrorSchema.safeParse(await response.json().catch(() => null));
  throw new IngredientRejectedError(error.data?.code);
}
