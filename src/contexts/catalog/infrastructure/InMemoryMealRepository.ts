import type { Meal } from '../domain/Meal.ts';
import { MealNameAlreadyInCatalogError } from '../domain/MealNameAlreadyInCatalogError.ts';
import type { MealRepository } from '../domain/MealRepository.ts';

export class InMemoryMealRepository implements MealRepository {
  private readonly meals: Meal[] = [];

  async save(meal: Meal): Promise<void> {
    const isNameTaken = this.meals.some(
      (stored) => stored.name.key === meal.name.key && stored.id.value !== meal.id.value,
    );
    if (isNameTaken) throw new MealNameAlreadyInCatalogError(meal.name.value);

    const position = this.meals.findIndex((stored) => stored.id.value === meal.id.value);
    if (position === -1) this.meals.push(meal);
    else this.meals[position] = meal;
  }

  async existsWithNameKey(nameKey: string): Promise<boolean> {
    return this.meals.some((meal) => meal.name.key === nameKey);
  }

  async findAll(): Promise<Meal[]> {
    return [...this.meals];
  }
}
