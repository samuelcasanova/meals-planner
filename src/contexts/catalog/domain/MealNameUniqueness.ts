import type { Meal } from './Meal.ts';
import { MealNameAlreadyInCatalogError } from './MealNameAlreadyInCatalogError.ts';
import type { MealRepository } from './MealRepository.ts';

export class MealNameUniqueness {
  private readonly meals: MealRepository;

  constructor(meals: MealRepository) {
    this.meals = meals;
  }

  async ensureAvailable(meal: Meal): Promise<void> {
    if (await this.meals.isNameTakenByAnotherMeal(meal)) {
      throw new MealNameAlreadyInCatalogError(meal.name.value);
    }
  }
}
