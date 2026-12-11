import { beforeEach, describe, expect, it } from 'vitest';
import { InvalidCategoryError } from '../domain/InvalidCategoryError.ts';
import { MealNameAlreadyInCatalogError } from '../domain/MealNameAlreadyInCatalogError.ts';
import { MealNameRequiredError } from '../domain/MealNameRequiredError.ts';
import { MealNotFoundError } from '../domain/MealNotFoundError.ts';
import { InMemoryMealRepository } from '../infrastructure/InMemoryMealRepository.ts';
import { AddMeal } from './AddMeal.ts';
import { EditMeal } from './EditMeal.ts';
import { ListMeals } from './ListMeals.ts';

describe('EditMeal', () => {
  let meals: InMemoryMealRepository;
  let editMeal: EditMeal;
  let chickpeasId: string;

  beforeEach(async () => {
    meals = new InMemoryMealRepository();
    editMeal = new EditMeal(meals);
    await new AddMeal(meals).run({ name: 'Lentejas', category: 'green' });
    chickpeasId = (await new AddMeal(meals).run({ name: 'Garbanzos', category: 'green' })).id;
  });

  const listed = async () => (await new ListMeals(meals).run()).map(({ name, category }) => `${name} ${category}`);

  it('changes name and category, keeping id and active flag', async () => {
    const view = await editMeal.run({ id: chickpeasId, name: '  Garbanzos   con espinacas ', category: 'blue' });

    expect(view).toEqual({ id: chickpeasId, name: 'Garbanzos con espinacas', category: 'blue', active: true });
    expect(await listed()).toEqual(['Garbanzos con espinacas blue', 'Lentejas green']);
  });

  it('allows respelling its own name', async () => {
    await editMeal.run({ id: chickpeasId, name: 'GARBANZOS', category: 'green' });

    expect(await listed()).toEqual(['GARBANZOS green', 'Lentejas green']);
  });

  it.each([
    ['lentejas', 'green', MealNameAlreadyInCatalogError],
    ['  ', 'green', MealNameRequiredError],
    ['Garbanzos', 'yellow', InvalidCategoryError],
  ])('rejects "%s" %s and leaves the meal unchanged', async (name, category, error) => {
    await expect(editMeal.run({ id: chickpeasId, name, category })).rejects.toThrow(error);
    expect(await listed()).toEqual(['Garbanzos green', 'Lentejas green']);
  });

  it('rejects an unknown meal', async () => {
    await expect(editMeal.run({ id: crypto.randomUUID(), name: 'Paella', category: 'red' })).rejects.toThrow(
      MealNotFoundError,
    );
  });
});
