import { beforeEach, describe, expect, it } from 'vitest';
import { MealNotFoundError } from '../domain/MealNotFoundError.ts';
import { InMemoryIngredientRepository } from '../infrastructure/InMemoryIngredientRepository.ts';
import { InMemoryMealRepository } from '../infrastructure/InMemoryMealRepository.ts';
import { AddIngredient } from './AddIngredient.ts';
import { AddMeal } from './AddMeal.ts';
import { DeactivateMeal } from './DeactivateMeal.ts';
import { GetMeal } from './GetMeal.ts';

describe('DeactivateMeal', () => {
  let meals: InMemoryMealRepository;
  let ingredients: InMemoryIngredientRepository;
  let mealId: string;

  beforeEach(async () => {
    meals = new InMemoryMealRepository();
    ingredients = new InMemoryIngredientRepository();
    const onion = (await new AddIngredient(ingredients).run({ name: 'Cebolla' })).id;
    mealId = (await new AddMeal(meals, ingredients).run({ name: 'Pizza', category: 'red', ingredientIds: [onion] })).id;
  });

  it('sets the meal inactive and leaves every detail unchanged', async () => {
    const before = await new GetMeal(meals, ingredients).run({ id: mealId });

    const view = await new DeactivateMeal(meals, ingredients).run({ id: mealId });

    expect(view).toEqual({ ...before, active: false });
    expect(await new GetMeal(meals, ingredients).run({ id: mealId })).toEqual(view);
  });

  it('rejects an unknown meal', async () => {
    await expect(new DeactivateMeal(meals, ingredients).run({ id: crypto.randomUUID() })).rejects.toThrow(
      MealNotFoundError,
    );
  });
});
