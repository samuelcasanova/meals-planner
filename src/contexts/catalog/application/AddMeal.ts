import { Category } from '../domain/Category.ts';
import { Meal } from '../domain/Meal.ts';
import { MealName } from '../domain/MealName.ts';
import { MealNameUniqueness } from '../domain/MealNameUniqueness.ts';
import type { MealRepository } from '../domain/MealRepository.ts';
import { toMealView, type MealView } from './MealView.ts';

export class AddMeal {
  private readonly meals: MealRepository;
  private readonly uniqueness: MealNameUniqueness;

  constructor(meals: MealRepository) {
    this.meals = meals;
    this.uniqueness = new MealNameUniqueness(meals);
  }

  async run(input: { name: string; category: string }): Promise<MealView> {
    const meal = Meal.add({ name: MealName.from(input.name), category: Category.from(input.category) });
    await this.uniqueness.ensureAvailable(meal);
    await this.meals.save(meal);
    return toMealView(meal);
  }
}
