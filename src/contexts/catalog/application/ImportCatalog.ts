import { CatalogNotEmptyError } from '../domain/CatalogNotEmptyError.ts';
import { Category } from '../domain/Category.ts';
import { DuplicateIngredientError } from '../domain/DuplicateIngredientError.ts';
import { Ingredient } from '../domain/Ingredient.ts';
import { ImportEntryToReviewError } from '../domain/ImportEntryToReviewError.ts';
import { IngredientName } from '../domain/IngredientName.ts';
import type { IngredientRepository } from '../domain/IngredientRepository.ts';
import { Meal } from '../domain/Meal.ts';
import { MealName } from '../domain/MealName.ts';
import { MealNameAlreadyInCatalogError } from '../domain/MealNameAlreadyInCatalogError.ts';
import type { MealRepository } from '../domain/MealRepository.ts';
import { Placement } from '../domain/Placement.ts';

export interface ImportEntry {
  name: string;
  category: string;
  ingredients: string[];
  review?: string;
}

export class ImportCatalog {
  private readonly meals: MealRepository;
  private readonly ingredients: IngredientRepository;

  constructor(meals: MealRepository, ingredients: IngredientRepository) {
    this.meals = meals;
    this.ingredients = ingredients;
  }

  async run(entries: readonly ImportEntry[]): Promise<{ meals: number; ingredients: number }> {
    await this.ensureCatalogIsEmpty();
    ensureNoneToReview(entries);
    const { meals, ingredients } = build(entries);
    for (const ingredient of ingredients) await this.ingredients.save(ingredient);
    for (const meal of meals) await this.meals.save(meal);
    return { meals: meals.length, ingredients: ingredients.length };
  }

  private async ensureCatalogIsEmpty(): Promise<void> {
    const [meals, ingredients] = await Promise.all([this.meals.findAll(), this.ingredients.findAll()]);
    if (meals.length > 0 || ingredients.length > 0) throw new CatalogNotEmptyError();
  }
}

function ensureNoneToReview(entries: readonly ImportEntry[]): void {
  const marked = entries.filter((entry) => entry.review !== undefined).map((entry) => entry.name);
  if (marked.length > 0) throw new ImportEntryToReviewError(marked);
}

function build(entries: readonly ImportEntry[]): { meals: Meal[]; ingredients: Ingredient[] } {
  const ingredientsByKey = new Map<string, Ingredient>();
  const mealKeys = new Set<string>();
  const meals = entries.map((entry) => {
    const name = MealName.from(entry.name);
    if (mealKeys.has(name.key)) throw new MealNameAlreadyInCatalogError(name.value);
    mealKeys.add(name.key);
    const listedKeys = new Set<string>();
    const ingredientIds = entry.ingredients.map((raw) => {
      const ingredientName = IngredientName.from(raw);
      if (listedKeys.has(ingredientName.key)) throw new DuplicateIngredientError(ingredientName.value, name.value);
      listedKeys.add(ingredientName.key);
      const ingredient = ingredientsByKey.get(ingredientName.key) ?? Ingredient.add(ingredientName);
      ingredientsByKey.set(ingredientName.key, ingredient);
      return ingredient.id;
    });
    return Meal.add({ name, category: Category.from(entry.category), ingredientIds, placement: Placement.default() });
  });
  return { meals, ingredients: [...ingredientsByKey.values()] };
}
