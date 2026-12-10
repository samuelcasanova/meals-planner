import type { Meal } from '../domain/Meal.ts';
import type { MealRepository } from '../domain/MealRepository.ts';

export class InMemoryMealRepository implements MealRepository {
  private readonly meals: Meal[] = [];

  async save(meal: Meal): Promise<void> {
    this.meals.push(meal);
  }

  async existsWithNameKey(nameKey: string): Promise<boolean> {
    return this.meals.some((meal) => meal.name.key === nameKey);
  }

  async findAll(): Promise<Meal[]> {
    return [...this.meals];
  }
}
