import { beforeEach, describe, expect, it } from 'vitest';
import { InvalidCategoryError } from '../domain/InvalidCategoryError.ts';
import { MealNameAlreadyInCatalogError } from '../domain/MealNameAlreadyInCatalogError.ts';
import { MealNameRequiredError } from '../domain/MealNameRequiredError.ts';
import { InMemoryMealRepository } from '../infrastructure/InMemoryMealRepository.ts';
import { AddMeal } from './AddMeal.ts';

describe('AddMeal', () => {
  let repository: InMemoryMealRepository;
  let addMeal: AddMeal;

  beforeEach(() => {
    repository = new InMemoryMealRepository();
    addMeal = new AddMeal(repository);
  });

  const storedNames = async () => (await repository.findAll()).map((meal) => meal.name.value);

  it('adds an active meal to the catalog', async () => {
    const added = await addMeal.run({ name: 'Lentejas', category: 'green' });

    expect(added).toEqual({ id: expect.any(String), name: 'Lentejas', category: 'green', active: true });
    expect(await storedNames()).toEqual(['Lentejas']);
  });

  it.each([
    ['Fajitas de pollo', 'fajitas de  POLLO'],
    ['Salmón al horno', 'Salmon al horno'],
  ])('rejects adding "%s" again as "%s"', async (name, sameName) => {
    await addMeal.run({ name, category: 'blue' });

    await expect(addMeal.run({ name: sameName, category: 'red' })).rejects.toThrow(MealNameAlreadyInCatalogError);
    expect(await storedNames()).toEqual([name]);
  });

  it.each([
    [{ name: '   ', category: 'green' }, MealNameRequiredError],
    [{ name: 'Paella', category: 'yellow' }, InvalidCategoryError],
  ])('rejects %o and leaves the catalog unchanged', async (input, error) => {
    await expect(addMeal.run(input)).rejects.toThrow(error);
    expect(await storedNames()).toEqual([]);
  });
});
