import type { IngredientId } from '../../shared-kernel/IngredientId.ts';
import type { MealId } from '../../shared-kernel/MealId.ts';
import type { Meal } from '../domain/Meal.ts';
import type { MealRepository } from '../domain/MealRepository.ts';

export class InMemoryMealRepository implements MealRepository {
  private readonly meals: Meal[] = [];

  async save(meal: Meal): Promise<void> {
    const position = this.meals.findIndex((stored) => stored.id.value === meal.id.value);
    if (position === -1) this.meals.push(meal);
    else this.meals[position] = meal;
  }

  async remove(id: MealId): Promise<void> {
    const position = this.meals.findIndex((stored) => stored.id.value === id.value);
    if (position !== -1) this.meals.splice(position, 1);
  }

  async findById(id: MealId): Promise<Meal | undefined> {
    return this.meals.find((stored) => stored.id.value === id.value);
  }

  async findAll(): Promise<Meal[]> {
    return [...this.meals];
  }

  async isNameTakenByAnotherMeal(meal: Meal): Promise<boolean> {
    return this.meals.some((stored) => stored.name.key === meal.name.key && stored.id.value !== meal.id.value);
  }

  async isIngredientListed(id: IngredientId): Promise<boolean> {
    return this.meals.some((meal) => meal.ingredientIds.some((listed) => listed.value === id.value));
  }
}
