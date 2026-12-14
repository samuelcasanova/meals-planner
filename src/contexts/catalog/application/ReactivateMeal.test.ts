import { beforeEach, describe, expect, it } from 'vitest';
import { MealNotFoundError } from '../domain/MealNotFoundError.ts';
import { InMemoryIngredientRepository } from '../infrastructure/InMemoryIngredientRepository.ts';
import { InMemoryMealRepository } from '../infrastructure/InMemoryMealRepository.ts';
import { AddIngredient } from './AddIngredient.ts';
import { AddMeal } from './AddMeal.ts';
import { ReactivateMeal } from './ReactivateMeal.ts';
import { GetMeal } from './GetMeal.ts';
import { DeactivateMeal } from './DeactivateMeal.ts';
describe('ReactivateMeal', () => {
  let meals: InMemoryMealRepository;
  let ingredients: InMemoryIngredientRepository;
  let mealId: string;

  beforeEach(async () => {
    meals = new InMemoryMealRepository();
    ingredients = new InMemoryIngredientRepository();
    const onion = (await new AddIngredient(ingredients).run({ name: 'Cebolla' })).id;
    mealId = (await new AddMeal(meals, ingredients).run({ name: 'Pizza', category: 'red', ingredientIds: [onion] })).id;
    await new DeactivateMeal(meals, ingredients).run({ id: mealId });
  });

  it('sets the meal active and leaves every detail unchanged', async () => {
    const before = await new GetMeal(meals, ingredients).run({ id: mealId });

    const view = await new ReactivateMeal(meals, ingredients).run({ id: mealId });

    expect(view).toEqual({ ...before, active: true });
    expect(await new GetMeal(meals, ingredients).run({ id: mealId })).toEqual(view);
  });

  it('rejects an unknown meal', async () => {
    await expect(new ReactivateMeal(meals, ingredients).run({ id: crypto.randomUUID() })).rejects.toThrow(
      MealNotFoundError,
    );
  });
});
