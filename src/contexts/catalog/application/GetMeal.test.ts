import { describe, expect, it } from 'vitest';
import { MealNotFoundError } from '../domain/MealNotFoundError.ts';
import { InMemoryMealRepository } from '../infrastructure/InMemoryMealRepository.ts';
import { AddMeal } from './AddMeal.ts';
import { GetMeal } from './GetMeal.ts';

describe('GetMeal', () => {
  it('returns the meal with the given id', async () => {
    const meals = new InMemoryMealRepository();
    const added = await new AddMeal(meals).run({ name: 'Lentejas', category: 'green' });

    expect(await new GetMeal(meals).run({ id: added.id })).toEqual(added);
  });

  it('rejects an unknown meal', async () => {
    await expect(new GetMeal(new InMemoryMealRepository()).run({ id: crypto.randomUUID() })).rejects.toThrow(
      MealNotFoundError,
    );
  });
});
