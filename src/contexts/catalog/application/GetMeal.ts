import { MealId } from '../../shared-kernel/MealId.ts';
import type { IngredientRepository } from '../domain/IngredientRepository.ts';
import { MealNotFoundError } from '../domain/MealNotFoundError.ts';
import type { MealRepository } from '../domain/MealRepository.ts';
import { MealViews, type MealView } from './MealView.ts';

export class GetMeal {
  private readonly meals: MealRepository;
  private readonly views: MealViews;

  constructor(meals: MealRepository, ingredients: IngredientRepository) {
    this.meals = meals;
    this.views = new MealViews(ingredients);
  }

  async run(input: { id: string }): Promise<MealView> {
    const meal = await this.meals.findById(MealId.from(input.id));
    if (!meal) throw new MealNotFoundError(input.id);
    return this.views.one(meal);
  }
}
