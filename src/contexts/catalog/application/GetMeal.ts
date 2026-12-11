import { MealId } from '../../shared-kernel/MealId.ts';
import { MealNotFoundError } from '../domain/MealNotFoundError.ts';
import type { MealRepository } from '../domain/MealRepository.ts';
import { toMealView, type MealView } from './MealView.ts';

export class GetMeal {
  private readonly meals: MealRepository;

  constructor(meals: MealRepository) {
    this.meals = meals;
  }

  async run(input: { id: string }): Promise<MealView> {
    const meal = await this.meals.findById(MealId.from(input.id));
    if (!meal) throw new MealNotFoundError(input.id);
    return toMealView(meal);
  }
}
