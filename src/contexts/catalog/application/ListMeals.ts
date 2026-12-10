import type { MealRepository } from '../domain/MealRepository.ts';
import { toMealView, type MealView } from './MealView.ts';

export class ListMeals {
  private readonly meals: MealRepository;

  constructor(meals: MealRepository) {
    this.meals = meals;
  }

  async run(): Promise<MealView[]> {
    const meals = await this.meals.findAll();
    return meals.sort((one, other) => one.name.key.localeCompare(other.name.key, 'es')).map(toMealView);
  }
}
