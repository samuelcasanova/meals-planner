import { shoppingListSchema, type NeededIngredient } from '../../contracts/shoppingList.ts';

export const shoppingListQueryKey = ['shopping-list'];

export async function fetchShoppingList(): Promise<NeededIngredient[]> {
  const response = await fetch('/api/shopping-list');
  if (!response.ok) throw new Error(`GET /api/shopping-list answered ${response.status}`);
  return shoppingListSchema.parse(await response.json());
}
