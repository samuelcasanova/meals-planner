import { Category } from '../domain/Category.ts';
import { Meal } from '../domain/Meal.ts';
import { MealName } from '../domain/MealName.ts';
import { MealNameAlreadyInCatalogError } from '../domain/MealNameAlreadyInCatalogError.ts';
import type { MealRepository } from '../domain/MealRepository.ts';
import { toMealView, type MealView } from './MealView.ts';

export class AddMeal {
  private readonly meals: MealRepository;

  constructor(meals: MealRepository) {
    this.meals = meals;
  }

  async run(input: { name: string; category: string }): Promise<MealView> {
    const meal = Meal.add(MealName.from(input.name), Category.from(input.category));
    if (await this.meals.existsWithNameKey(meal.name.key)) {
      throw new MealNameAlreadyInCatalogError(meal.name.value);
    }
    await this.meals.save(meal);
    return toMealView(meal);
  }
}
