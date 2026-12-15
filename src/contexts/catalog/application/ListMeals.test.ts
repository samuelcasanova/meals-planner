import { beforeEach, describe, expect, it } from 'vitest';
import { InvalidCategoryError } from '../domain/InvalidCategoryError.ts';
import { InMemoryIngredientRepository } from '../infrastructure/InMemoryIngredientRepository.ts';
import { InMemoryMealRepository } from '../infrastructure/InMemoryMealRepository.ts';
import { AddIngredient } from './AddIngredient.ts';
import { AddMeal } from './AddMeal.ts';
import { DeactivateMeal } from './DeactivateMeal.ts';
import { ListMeals } from './ListMeals.ts';
import { RenameIngredient } from './RenameIngredient.ts';

describe('ListMeals', () => {
  it('Alphabetical order', async () => {
    const repository = new InMemoryMealRepository();
    const ingredients = new InMemoryIngredientRepository();
    for (const name of ['Tortilla', 'ensalada', 'Éclair', 'Albóndigas']) {
      await new AddMeal(repository, ingredients).run({ name, category: 'blue' });
    }

    const meals = await new ListMeals(repository, ingredients).run();

    expect(meals.map((meal) => meal.name)).toEqual(['Albóndigas', 'Éclair', 'ensalada', 'Tortilla']);
    expect(meals[0]).toEqual({
      id: expect.any(String),
      name: 'Albóndigas',
      category: 'blue',
      ingredients: [],
      placement: expect.objectContaining({ repeatGap: 2 }),
      active: true,
    });
  });

  it('Inactive meals listed', async () => {
    const repository = new InMemoryMealRepository();
    const ingredients = new InMemoryIngredientRepository();
    const addMeal = new AddMeal(repository, ingredients);
    await addMeal.run({ name: 'Tortilla', category: 'blue' });
    const { id } = await addMeal.run({ name: 'Ensalada', category: 'green' });
    await new DeactivateMeal(repository, ingredients).run({ id });

    const meals = await new ListMeals(repository, ingredients).run();

    expect(meals.map(({ name, active }) => ({ name, active }))).toEqual([
      { name: 'Ensalada', active: false },
      { name: 'Tortilla', active: true },
    ]);
  });

  it('is empty for an empty catalog', async () => {
    expect(await new ListMeals(new InMemoryMealRepository(), new InMemoryIngredientRepository()).run()).toEqual([]);
  });

  describe('narrowed', () => {
    let meals: InMemoryMealRepository;
    let ingredients: InMemoryIngredientRepository;

    beforeEach(async () => {
      meals = new InMemoryMealRepository();
      ingredients = new InMemoryIngredientRepository();
      const garbanzos = (await new AddIngredient(ingredients).run({ name: 'Garbanzos' })).id;
      const lemon = (await new AddIngredient(ingredients).run({ name: 'Limón' })).id;
      const add = (name: string, category: string, ingredientIds: string[] = []) =>
        new AddMeal(meals, ingredients).run({ name, category, ingredientIds });
      await add('Cocido', 'red', [garbanzos]);
      await add('Salmón al horno', 'blue', [lemon]);
      await add('Ensalada de pasta', 'green');
      await add('Pasta carbonara', 'red');
      await add('Ensalada', 'green');
    });

    const names = async (input: { search?: string; category?: string }) =>
      (await new ListMeals(meals, ingredients).run(input)).map((meal) => meal.name);

    it('lists everything without search or category', async () => {
      expect(await names({})).toHaveLength(5);
      expect(await names({ search: '   ' })).toHaveLength(5);
    });

    it('Match by ingredient, accents ignored', async () => {
      expect(await names({ search: '  LIMON ' })).toEqual(['Salmón al horno']);
    });

    it('matches part of a meal name, ignoring case and accents', async () => {
      expect(await names({ search: 'salmon AL' })).toEqual(['Salmón al horno']);
    });

    it('matches the current name of a renamed ingredient, not the old one', async () => {
      const [garbanzos] = await ingredients.findAll();
      await new RenameIngredient(ingredients).run({ id: garbanzos!.id.value, name: 'Garbanzos de bote' });

      expect(await names({ search: 'bote' })).toEqual(['Cocido']);
      expect(await names({ search: 'zzz' })).toEqual([]);
    });

    it('narrows to one category', async () => {
      expect(await names({ category: 'red' })).toEqual(['Cocido', 'Pasta carbonara']);
    });

    it('Category and search combined', async () => {
      expect(await names({ search: 'pasta', category: 'green' })).toEqual(['Ensalada de pasta']);
    });

    it('rejects an unknown category', async () => {
      await expect(names({ category: 'yellow' })).rejects.toThrow(InvalidCategoryError);
    });
  });
});
