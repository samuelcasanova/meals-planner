import type { IngredientRepository } from '../domain/IngredientRepository.ts';
import type { MealRepository } from '../domain/MealRepository.ts';
import { MealViews, type MealView } from './MealView.ts';

export class ListMeals {
  private readonly meals: MealRepository;
  private readonly views: MealViews;

  constructor(meals: MealRepository, ingredients: IngredientRepository) {
    this.meals = meals;
    this.views = new MealViews(ingredients);
  }

  async run(): Promise<MealView[]> {
    const meals = await this.meals.findAll();
    return this.views.of(meals.sort((one, other) => one.name.key.localeCompare(other.name.key, 'es')));
  }
}
