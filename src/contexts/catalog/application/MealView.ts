import type { CategoryValue } from '../domain/Category.ts';
import type { Meal } from '../domain/Meal.ts';

export interface MealView {
  id: string;
  name: string;
  category: CategoryValue;
  active: boolean;
}

export function toMealView(meal: Meal): MealView {
  return { id: meal.id.value, name: meal.name.value, category: meal.category.value, active: meal.active };
}
