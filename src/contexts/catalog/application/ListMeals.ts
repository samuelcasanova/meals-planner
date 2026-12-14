import { Category } from '../domain/Category.ts';
import type { IngredientRepository } from '../domain/IngredientRepository.ts';
import type { Meal } from '../domain/Meal.ts';
import type { MealRepository } from '../domain/MealRepository.ts';
import { nameKey, tidyName } from '../domain/names.ts';
import { MealViews, type MealView } from './MealView.ts';

export class ListMeals {
  private readonly meals: MealRepository;
  private readonly ingredients: IngredientRepository;
  private readonly views: MealViews;

  constructor(meals: MealRepository, ingredients: IngredientRepository) {
    this.meals = meals;
    this.ingredients = ingredients;
    this.views = new MealViews(ingredients);
  }

  async run(input: { search?: string; category?: string } = {}): Promise<MealView[]> {
    const category = input.category === undefined ? undefined : Category.from(input.category);
    const search = nameKey(tidyName(input.search ?? ''));
    const ingredientKeys = await this.ingredientKeys();

    const matches = (meal: Meal) =>
      (category === undefined || meal.category.value === category.value) &&
      (search === '' ||
        meal.name.key.includes(search) ||
        meal.ingredientIds.some((id) => ingredientKeys.get(id.value)?.includes(search)));

    const found = (await this.meals.findAll()).filter(matches);
    return this.views.of(found.sort((one, other) => one.name.key.localeCompare(other.name.key, 'es')));
  }

  private async ingredientKeys(): Promise<Map<string, string>> {
    const all = await this.ingredients.findAll();
    return new Map(all.map((ingredient) => [ingredient.id.value, ingredient.name.key]));
  }
}
