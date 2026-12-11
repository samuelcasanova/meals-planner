import { describe, expect, it } from 'vitest';
import { InMemoryMealRepository } from '../infrastructure/InMemoryMealRepository.ts';
import { AddMeal } from './AddMeal.ts';
import { ListMeals } from './ListMeals.ts';

describe('ListMeals', () => {
  it('orders meals by name ignoring case and accents', async () => {
    const repository = new InMemoryMealRepository();
    for (const name of ['Tortilla', 'ensalada', 'Éclair', 'Albóndigas']) {
      await new AddMeal(repository).run({ name, category: 'blue' });
    }

    const meals = await new ListMeals(repository).run();

    expect(meals.map((meal) => meal.name)).toEqual(['Albóndigas', 'Éclair', 'ensalada', 'Tortilla']);
    expect(meals[0]).toEqual({
      id: expect.any(String),
      name: 'Albóndigas',
      category: 'blue',
      placement: expect.objectContaining({ repeatGap: 2 }),
      active: true,
    });
  });

  it('is empty for an empty catalog', async () => {
    expect(await new ListMeals(new InMemoryMealRepository()).run()).toEqual([]);
  });
});
