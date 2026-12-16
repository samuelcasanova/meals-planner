import type { Mealtime } from '../../shared-kernel/Mealtime.ts';
import type { CategoryValue } from '../domain/Category.ts';
import { IngredientNotFoundError } from '../domain/IngredientNotFoundError.ts';
import type { IngredientRepository } from '../domain/IngredientRepository.ts';
import type { Meal } from '../domain/Meal.ts';
import type { Weekday } from '../../shared-kernel/Weekday.ts';

export interface MealView {
  id: string;
  name: string;
  category: CategoryValue;
  ingredients: { id: string; name: string }[];
  placement: {
    mealtimes: Mealtime[];
    weekdays: Weekday[];
    season: number[];
    repeatGap: number;
    fixed: boolean;
  };
  active: boolean;
}

export class MealViews {
  private readonly ingredients: IngredientRepository;

  constructor(ingredients: IngredientRepository) {
    this.ingredients = ingredients;
  }

  async of(meals: readonly Meal[]): Promise<MealView[]> {
    const namesById = new Map((await this.ingredients.findAll()).map(({ id, name }) => [id.value, name.value]));
    return meals.map((meal) => toMealView(meal, namesById));
  }

  async one(meal: Meal): Promise<MealView> {
    const [view] = await this.of([meal]);
    return view!;
  }
}

function toMealView(meal: Meal, ingredientNames: ReadonlyMap<string, string>): MealView {
  const { mealtimes, weekdays, season, repeatGap, fixed } = meal.placement;
  return {
    id: meal.id.value,
    name: meal.name.value,
    category: meal.category.value,
    ingredients: meal.ingredientIds.map(({ value }) => {
      const name = ingredientNames.get(value);
      if (name === undefined) throw new IngredientNotFoundError(value);
      return { id: value, name };
    }),
    placement: { mealtimes: [...mealtimes], weekdays: [...weekdays], season: [...season], repeatGap, fixed },
    active: meal.active,
  };
}
