import { shoppingListSchema, type NeededIngredient } from '../../contracts/shoppingList.ts';

export const shoppingListQueryKey = ['shopping-list'];

export async function fetchShoppingList(): Promise<NeededIngredient[]> {
  const response = await fetch('/api/shopping-list');
  if (!response.ok) throw new Error(`GET /api/shopping-list answered ${response.status}`);
  return shoppingListSchema.parse(await response.json());
}

export async function clearShoppingList(): Promise<void> {
  const response = await fetch('/api/shopping-list/clear', { method: 'POST' });
  if (!response.ok) throw new Error(`POST /api/shopping-list/clear answered ${response.status}`);
}
