import { beforeEach, describe, expect, it } from 'vitest';
import { DuplicateIngredientError } from '../domain/DuplicateIngredientError.ts';
import { FixedMealNeedsOneSlotError } from '../domain/FixedMealNeedsOneSlotError.ts';
import { FixedSlotTakenError } from '../domain/FixedSlotTakenError.ts';
import { IngredientNotFoundError } from '../domain/IngredientNotFoundError.ts';
import { InvalidCategoryError } from '../domain/InvalidCategoryError.ts';
import { InvalidPlacementError } from '../domain/InvalidPlacementError.ts';
import { MealNameAlreadyInCatalogError } from '../domain/MealNameAlreadyInCatalogError.ts';
import { MealNameRequiredError } from '../domain/MealNameRequiredError.ts';
import { MealNotFoundError } from '../domain/MealNotFoundError.ts';
import { WeekdayRequiredError } from '../domain/WeekdayRequiredError.ts';
import { InMemoryIngredientRepository } from '../infrastructure/InMemoryIngredientRepository.ts';
import { InMemoryMealRepository } from '../infrastructure/InMemoryMealRepository.ts';
import { AddIngredient } from './AddIngredient.ts';
import { AddMeal } from './AddMeal.ts';
import { DeactivateMeal } from './DeactivateMeal.ts';
import { EditMeal } from './EditMeal.ts';
import { ListMeals } from './ListMeals.ts';

const dinnerOnFridays = { mealtimes: ['dinner'], weekdays: ['friday'], season: [11, 12], repeatGap: 3, fixed: false };

describe('EditMeal', () => {
  let meals: InMemoryMealRepository;
  let ingredients: InMemoryIngredientRepository;
  let editMeal: EditMeal;
  let chickpeasId: string;
  let onion: string;

  beforeEach(async () => {
    meals = new InMemoryMealRepository();
    ingredients = new InMemoryIngredientRepository();
    editMeal = new EditMeal(meals, ingredients);
    onion = (await new AddIngredient(ingredients).run({ name: 'Cebolla' })).id;
    await new AddMeal(meals, ingredients).run({ name: 'Lentejas', category: 'green' });
    chickpeasId = (await new AddMeal(meals, ingredients).run({ name: 'Garbanzos', category: 'green' })).id;
  });

  const edit = (changes: {
    name?: string;
    category?: string;
    ingredientIds?: string[];
    placement?: typeof dinnerOnFridays;
  }) =>
    editMeal.run({
      id: chickpeasId,
      name: 'Garbanzos',
      category: 'green',
      ingredientIds: [],
      placement: dinnerOnFridays,
      ...changes,
    });

  const listed = async () =>
    (await new ListMeals(meals, ingredients).run()).map(({ name, category }) => `${name} ${category}`);

  it('replaces name, category and placement, keeping id and active flag', async () => {
    const view = await edit({ name: '  Garbanzos   con espinacas ', category: 'blue', ingredientIds: [onion] });

    expect(view).toEqual({
      id: chickpeasId,
      name: 'Garbanzos con espinacas',
      category: 'blue',
      ingredients: [{ id: onion, name: 'Cebolla' }],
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
    ["Rename to another meal's name", { name: 'lentejas' }, MealNameAlreadyInCatalogError],
    ['rejects an empty name', { name: '  ' }, MealNameRequiredError],
    ['rejects an unknown category', { category: 'yellow' }, InvalidCategoryError],
    ['rejects an unknown ingredient', { ingredientIds: [crypto.randomUUID()] }, IngredientNotFoundError],
    ['rejects no weekday', { placement: { ...dinnerOnFridays, weekdays: [] } }, WeekdayRequiredError],
    ['Repeat gap out of range', { placement: { ...dinnerOnFridays, repeatGap: 9 } }, InvalidPlacementError],
  ])('%s', async (_, changes, error) => {
    const before = await new ListMeals(meals, ingredients).run();

    await expect(edit(changes)).rejects.toThrow(error);
    expect(await new ListMeals(meals, ingredients).run()).toEqual(before);
  });

  it('rejects the same ingredient twice', async () => {
    await expect(edit({ ingredientIds: [onion, onion] })).rejects.toThrow(DuplicateIngredientError);
  });

  it('rejects an unknown meal', async () => {
    await expect(
      editMeal.run({
        id: crypto.randomUUID(),
        name: 'Paella',
        category: 'red',
        ingredientIds: [],
        placement: dinnerOnFridays,
      }),
    ).rejects.toThrow(MealNotFoundError);
  });

  describe('fixing a meal to a slot', () => {
    const fixedTo = (mealtime: string, weekday: string) => ({
      mealtimes: [mealtime],
      weekdays: [weekday],
      season: [],
      repeatGap: 1,
      fixed: true,
    });
    const addFixed = async (name: string, mealtime: string, weekday: string) =>
      (await new AddMeal(meals, ingredients).run({ name, category: 'red', placement: fixedTo(mealtime, weekday) })).id;

    it('Slot already has a fixed meal', async () => {
      await addFixed('Embutidos', 'dinner', 'friday');
      const before = await new ListMeals(meals, ingredients).run();

      const fixing = edit({ placement: fixedTo('dinner', 'friday') });

      await expect(fixing).rejects.toThrow(FixedSlotTakenError);
      await expect(fixing).rejects.toThrow('"Embutidos"');
      expect(await new ListMeals(meals, ingredients).run()).toEqual(before);
    });

    it('Lunch and dinner of one day with a fixed meal each', async () => {
      await addFixed('Pizza', 'dinner', 'sunday');

      await edit({ placement: fixedTo('lunch', 'sunday') });

      const fixed = (await new ListMeals(meals, ingredients).run()).filter((meal) => meal.placement.fixed);
      expect(fixed.map((meal) => meal.name)).toEqual(['Garbanzos', 'Pizza']);
    });

    it('Inactive fixed meal keeps its slot', async () => {
      const id = await addFixed('Pizza', 'dinner', 'sunday');
      await new DeactivateMeal(meals, ingredients).run({ id });

      await expect(edit({ placement: fixedTo('dinner', 'sunday') })).rejects.toThrow('"Pizza"');
    });

    it('Slot free once its meal is no longer fixed', async () => {
      const id = await addFixed('Pizza', 'dinner', 'sunday');
      const unfixed = { ...fixedTo('dinner', 'sunday'), fixed: false };
      await editMeal.run({ id, name: 'Pizza', category: 'red', ingredientIds: [], placement: unfixed });

      const view = await edit({ placement: fixedTo('dinner', 'sunday') });

      expect(view.placement).toEqual(fixedTo('dinner', 'sunday'));
    });

    it('saves a fixed meal again in its own slot', async () => {
      await edit({ placement: fixedTo('dinner', 'sunday') });

      const view = await edit({ name: 'Garbanzos fritos', placement: fixedTo('dinner', 'sunday') });

      expect(view.name).toBe('Garbanzos fritos');
    });

    it('rejects fixing to more than one slot', async () => {
      const placement = { ...fixedTo('dinner', 'friday'), weekdays: ['friday', 'sunday'] };

      await expect(edit({ placement })).rejects.toThrow(FixedMealNeedsOneSlotError);
    });
  });
});
