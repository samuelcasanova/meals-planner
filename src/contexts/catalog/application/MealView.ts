import type { Mealtime } from '../../shared-kernel/Mealtime.ts';
import type { CategoryValue } from '../domain/Category.ts';
import type { Meal } from '../domain/Meal.ts';
import type { Weekday } from '../domain/Weekday.ts';

export interface MealView {
  id: string;
  name: string;
  category: CategoryValue;
  placement: {
    mealtimes: Mealtime[];
    weekdays: Weekday[];
    season: number[];
    repeatGap: number;
  };
  active: boolean;
}

export function toMealView(meal: Meal): MealView {
  const { mealtimes, weekdays, season, repeatGap } = meal.placement;
  return {
    id: meal.id.value,
    name: meal.name.value,
    category: meal.category.value,
    placement: { mealtimes: [...mealtimes], weekdays: [...weekdays], season: [...season], repeatGap },
    active: meal.active,
  };
}
