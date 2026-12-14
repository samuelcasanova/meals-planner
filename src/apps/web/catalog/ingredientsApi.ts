import {
  ingredientErrorSchema,
  ingredientSchema,
  ingredientsSchema,
  type AddIngredientRequest,
  type Ingredient,
  type RenameIngredientRequest,
} from '../../contracts/ingredients.ts';
import { IngredientRejectedError } from './IngredientRejectedError.ts';

export const ingredientsQueryKey = ['ingredients'];

export async function fetchIngredients(): Promise<Ingredient[]> {
  const response = await fetch('/api/ingredients');
  if (!response.ok) throw new Error(`GET /api/ingredients answered ${response.status}`);
  return ingredientsSchema.parse(await response.json());
}

async function send(method: 'POST' | 'PUT', url: string, ingredient: AddIngredientRequest): Promise<Ingredient> {
  const response = await fetch(url, {
    method,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(ingredient),
  });
  if (response.ok) return ingredientSchema.parse(await response.json());

  const error = ingredientErrorSchema.safeParse(await response.json().catch(() => null));
  throw new IngredientRejectedError(error.data?.code);
}

export const addIngredient = (ingredient: AddIngredientRequest) => send('POST', '/api/ingredients', ingredient);

export const renameIngredient = (id: string, ingredient: RenameIngredientRequest) =>
  send('PUT', `/api/ingredients/${id}`, ingredient);

export async function removeIngredient(id: string): Promise<void> {
  const response = await fetch(`/api/ingredients/${id}`, { method: 'DELETE' });
  if (response.ok) return;

  const error = ingredientErrorSchema.safeParse(await response.json().catch(() => null));
  throw new IngredientRejectedError(error.data?.code);
}
