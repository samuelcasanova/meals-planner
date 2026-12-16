import { beforeEach, describe, expect, it } from 'vitest';
import { DuplicateIngredientError } from '../domain/DuplicateIngredientError.ts';
import { FixedSlotTakenError } from '../domain/FixedSlotTakenError.ts';
import { IngredientNotFoundError } from '../domain/IngredientNotFoundError.ts';
import { InvalidCategoryError } from '../domain/InvalidCategoryError.ts';
import { MealNameAlreadyInCatalogError } from '../domain/MealNameAlreadyInCatalogError.ts';
import { MealNameRequiredError } from '../domain/MealNameRequiredError.ts';
import { MealtimeRequiredError } from '../domain/MealtimeRequiredError.ts';
import { InMemoryIngredientRepository } from '../infrastructure/InMemoryIngredientRepository.ts';
import { InMemoryMealRepository } from '../infrastructure/InMemoryMealRepository.ts';
import { AddIngredient } from './AddIngredient.ts';
import { AddMeal } from './AddMeal.ts';

const defaultPlacement = {
  mealtimes: ['lunch', 'dinner'],
  weekdays: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'],
  season: [],
  repeatGap: 2,
  fixed: false,
};

describe('AddMeal', () => {
  let repository: InMemoryMealRepository;
  let ingredients: InMemoryIngredientRepository;
  let addMeal: AddMeal;

  beforeEach(() => {
    repository = new InMemoryMealRepository();
    ingredients = new InMemoryIngredientRepository();
    addMeal = new AddMeal(repository, ingredients);
  });

  const listIngredient = async (name: string) => (await new AddIngredient(ingredients).run({ name })).id;

  const storedNames = async () => (await repository.findAll()).map((meal) => meal.name.value);

  it('Default placement', async () => {
    const added = await addMeal.run({ name: 'Lentejas', category: 'green' });

    expect(added).toEqual({
      id: expect.any(String),
      name: 'Lentejas',
      category: 'green',
      ingredients: [],
      placement: defaultPlacement,
      active: true,
    });
    expect(await storedNames()).toEqual(['Lentejas']);
  });

  it('adds a meal with its ingredients, in the order given, shown with their names', async () => {
    const onion = await listIngredient('Cebolla');
    const tomato = await listIngredient('Tomate');

    const added = await addMeal.run({ name: 'Sofrito', category: 'green', ingredientIds: [tomato, onion] });

    expect(added.ingredients).toEqual([
      { id: tomato, name: 'Tomate' },
      { id: onion, name: 'Cebolla' },
    ]);
  });

  it('rejects an ingredient that is not in the list', async () => {
    await expect(
      addMeal.run({ name: 'Sofrito', category: 'green', ingredientIds: [crypto.randomUUID()] }),
    ).rejects.toThrow(IngredientNotFoundError);
    expect(await storedNames()).toEqual([]);
  });

  it('rejects the same ingredient twice', async () => {
    const onion = await listIngredient('Cebolla');

    await expect(addMeal.run({ name: 'Sofrito', category: 'green', ingredientIds: [onion, onion] })).rejects.toThrow(
      DuplicateIngredientError,
    );
    expect(await storedNames()).toEqual([]);
  });

  it('adds a meal with the placement given', async () => {
    const placement = {
      mealtimes: ['dinner'],
      weekdays: ['friday', 'saturday'],
      season: [6, 7, 8],
      repeatGap: 4,
      fixed: false,
    };

    expect((await addMeal.run({ name: 'Gazpacho', category: 'green', placement })).placement).toEqual(placement);
  });

  it('rejects a fixed meal for a slot that another one has', async () => {
    const placement = { mealtimes: ['dinner'], weekdays: ['friday'], season: [], repeatGap: 1, fixed: true };
    await addMeal.run({ name: 'Embutidos', category: 'red', placement });

    await expect(addMeal.run({ name: 'Pizza', category: 'red', placement })).rejects.toThrow(FixedSlotTakenError);
    expect(await storedNames()).toEqual(['Embutidos']);
  });

  it.each([
    ['Same name in another spelling', 'Fajitas de pollo', 'fajitas de  POLLO'],
    ['Accents ignored', 'Salmón al horno', 'Salmon al horno'],
  ])('%s', async (_, name, sameName) => {
    await addMeal.run({ name, category: 'blue' });

    await expect(addMeal.run({ name: sameName, category: 'red' })).rejects.toThrow(MealNameAlreadyInCatalogError);
    expect(await storedNames()).toEqual([name]);
  });

  it.each([
    ['Empty name', { name: '   ', category: 'green' }, MealNameRequiredError],
    ['Unknown category', { name: 'Paella', category: 'yellow' }, InvalidCategoryError],
    [
      'No mealtime',
      { name: 'Paella', category: 'red', placement: { ...defaultPlacement, mealtimes: [] } },
      MealtimeRequiredError,
    ],
  ])('%s', async (_, input, error) => {
    await expect(addMeal.run(input)).rejects.toThrow(error);
    expect(await storedNames()).toEqual([]);
  });
});
