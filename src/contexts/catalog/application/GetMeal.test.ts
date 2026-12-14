import { describe, expect, it } from 'vitest';
import { MealNotFoundError } from '../domain/MealNotFoundError.ts';
import { InMemoryIngredientRepository } from '../infrastructure/InMemoryIngredientRepository.ts';
import { InMemoryMealRepository } from '../infrastructure/InMemoryMealRepository.ts';
import { AddIngredient } from './AddIngredient.ts';
import { AddMeal } from './AddMeal.ts';
import { GetMeal } from './GetMeal.ts';
import { RenameIngredient } from './RenameIngredient.ts';

describe('GetMeal', () => {
  it('returns the meal with the given id', async () => {
    const meals = new InMemoryMealRepository();
    const ingredients = new InMemoryIngredientRepository();
    const added = await new AddMeal(meals, ingredients).run({ name: 'Lentejas', category: 'green' });

    expect(await new GetMeal(meals, ingredients).run({ id: added.id })).toEqual(added);
  });

  it('shows an ingredient renamed after the meal was saved under its new name', async () => {
    const meals = new InMemoryMealRepository();
    const ingredients = new InMemoryIngredientRepository();
    const lemon = await new AddIngredient(ingredients).run({ name: 'Limon' });
    const added = await new AddMeal(meals, ingredients).run({
      name: 'Salmón',
      category: 'blue',
      ingredientIds: [lemon.id],
    });

    await new RenameIngredient(ingredients).run({ id: lemon.id, name: 'Limón' });

    expect((await new GetMeal(meals, ingredients).run({ id: added.id })).ingredients).toEqual([
      { id: lemon.id, name: 'Limón' },
    ]);
  });

  it('rejects an unknown meal', async () => {
    const get = new GetMeal(new InMemoryMealRepository(), new InMemoryIngredientRepository());

    await expect(get.run({ id: crypto.randomUUID() })).rejects.toThrow(MealNotFoundError);
  });
});
