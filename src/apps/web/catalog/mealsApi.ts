import { mealErrorSchema, mealsSchema, type AddMealRequest, type Meal } from '../../contracts/meals.ts';
import { AddMealRejectedError } from './AddMealRejectedError.ts';

export const mealsQueryKey = ['meals'];

export async function fetchMeals(): Promise<Meal[]> {
  const response = await fetch('/api/meals');
  if (!response.ok) throw new Error(`GET /api/meals answered ${response.status}`);
  return mealsSchema.parse(await response.json());
}

export async function addMeal(meal: AddMealRequest): Promise<void> {
  const response = await fetch('/api/meals', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(meal),
  });
  if (response.ok) return;

  const error = mealErrorSchema.safeParse(await response.json().catch(() => null));
  throw new AddMealRejectedError(error.data?.code);
}
