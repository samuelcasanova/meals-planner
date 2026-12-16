import {
  mealErrorSchema,
  mealSchema,
  mealsSchema,
  type AddMealRequest,
  type EditMealRequest,
  type Meal,
} from '../../contracts/meals.ts';
import { MealRejectedError } from './MealRejectedError.ts';

export const mealsQueryKey = ['meals'];

export interface MealFilter {
  search: string;
  category?: Meal['category'];
}

export const wholeCatalog: MealFilter = { search: '' };

export const mealListQueryKey = ({ search, category }: MealFilter) => [...mealsQueryKey, 'list', search, category];

export async function fetchMeals({ search, category }: MealFilter): Promise<Meal[]> {
  const query = new URLSearchParams();
  if (search.trim() !== '') query.set('search', search.trim());
  if (category) query.set('category', category);
  const url = query.size > 0 ? `/api/meals?${query}` : '/api/meals';

  const response = await fetch(url);
  if (!response.ok) throw new Error(`GET ${url} answered ${response.status}`);
  return mealsSchema.parse(await response.json());
}

export async function fetchMeal(id: string): Promise<Meal> {
  const response = await fetch(`/api/meals/${id}`);
  if (!response.ok) throw new Error(`GET /api/meals/${id} answered ${response.status}`);
  return mealSchema.parse(await response.json());
}

async function send(method: 'POST' | 'PUT', url: string, meal: AddMealRequest): Promise<void> {
  const response = await fetch(url, {
    method,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(meal),
  });
  if (response.ok) return;

  const error = mealErrorSchema.safeParse(await response.json().catch(() => null));
  throw new MealRejectedError(error.data?.code);
}

const changeActivity =
  (action: 'deactivate' | 'reactivate') =>
  async (id: string): Promise<Meal> => {
    const response = await fetch(`/api/meals/${id}/${action}`, { method: 'POST' });
    if (response.ok) return mealSchema.parse(await response.json());

    const error = mealErrorSchema.safeParse(await response.json().catch(() => null));
    throw new MealRejectedError(error.data?.code);
  };

export const deactivateMeal = changeActivity('deactivate');

export const reactivateMeal = changeActivity('reactivate');

export const addMeal = (meal: AddMealRequest) => send('POST', '/api/meals', meal);

export const editMeal = (id: string, meal: EditMealRequest) => send('PUT', `/api/meals/${id}`, meal);

export async function removeMeal(id: string): Promise<void> {
  const response = await fetch(`/api/meals/${id}`, { method: 'DELETE' });
  if (response.ok) return;

  const error = mealErrorSchema.safeParse(await response.json().catch(() => null));
  throw new MealRejectedError(error.data?.code);
}
