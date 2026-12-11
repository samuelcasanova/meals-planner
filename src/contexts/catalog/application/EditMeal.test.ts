import { beforeEach, describe, expect, it } from 'vitest';
import { InvalidCategoryError } from '../domain/InvalidCategoryError.ts';
import { InvalidPlacementError } from '../domain/InvalidPlacementError.ts';
import { MealNameAlreadyInCatalogError } from '../domain/MealNameAlreadyInCatalogError.ts';
import { MealNameRequiredError } from '../domain/MealNameRequiredError.ts';
import { MealNotFoundError } from '../domain/MealNotFoundError.ts';
import { WeekdayRequiredError } from '../domain/WeekdayRequiredError.ts';
import { InMemoryMealRepository } from '../infrastructure/InMemoryMealRepository.ts';
import { AddMeal } from './AddMeal.ts';
import { EditMeal } from './EditMeal.ts';
import { ListMeals } from './ListMeals.ts';

const dinnerOnFridays = { mealtimes: ['dinner'], weekdays: ['friday'], season: [11, 12], repeatGap: 3 };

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

  const edit = (changes: { name?: string; category?: string; placement?: typeof dinnerOnFridays }) =>
    editMeal.run({ id: chickpeasId, name: 'Garbanzos', category: 'green', placement: dinnerOnFridays, ...changes });

  const listed = async () => (await new ListMeals(meals).run()).map(({ name, category }) => `${name} ${category}`);

  it('replaces name, category and placement, keeping id and active flag', async () => {
    const view = await edit({ name: '  Garbanzos   con espinacas ', category: 'blue' });

    expect(view).toEqual({
      id: chickpeasId,
      name: 'Garbanzos con espinacas',
      category: 'blue',
      placement: dinnerOnFridays,
      active: true,
    });
    expect(await listed()).toEqual(['Garbanzos con espinacas blue', 'Lentejas green']);
  });

  it('allows respelling its own name', async () => {
    await edit({ name: 'GARBANZOS' });

    expect(await listed()).toEqual(['GARBANZOS green', 'Lentejas green']);
  });

  it.each([
    [{ name: 'lentejas' }, MealNameAlreadyInCatalogError],
    [{ name: '  ' }, MealNameRequiredError],
    [{ category: 'yellow' }, InvalidCategoryError],
    [{ placement: { ...dinnerOnFridays, weekdays: [] } }, WeekdayRequiredError],
    [{ placement: { ...dinnerOnFridays, repeatGap: 9 } }, InvalidPlacementError],
  ])('rejects %o and leaves the meal unchanged', async (changes, error) => {
    const before = await new ListMeals(meals).run();

    await expect(edit(changes)).rejects.toThrow(error);
    expect(await new ListMeals(meals).run()).toEqual(before);
  });

  it('rejects an unknown meal', async () => {
    await expect(
      editMeal.run({ id: crypto.randomUUID(), name: 'Paella', category: 'red', placement: dinnerOnFridays }),
    ).rejects.toThrow(MealNotFoundError);
  });
});
