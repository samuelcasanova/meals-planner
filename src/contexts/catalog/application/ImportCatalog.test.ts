import { beforeEach, describe, expect, it } from 'vitest';
import { CatalogNotEmptyError } from '../domain/CatalogNotEmptyError.ts';
import { DuplicateIngredientError } from '../domain/DuplicateIngredientError.ts';
import { Ingredient } from '../domain/Ingredient.ts';
import { ImportEntryToReviewError } from '../domain/ImportEntryToReviewError.ts';
import { InvalidCategoryError } from '../domain/InvalidCategoryError.ts';
import { MealNameAlreadyInCatalogError } from '../domain/MealNameAlreadyInCatalogError.ts';
import { MealNameRequiredError } from '../domain/MealNameRequiredError.ts';
import { Placement } from '../domain/Placement.ts';
import { InMemoryIngredientRepository } from '../infrastructure/InMemoryIngredientRepository.ts';
import { InMemoryMealRepository } from '../infrastructure/InMemoryMealRepository.ts';
import { AddMeal } from './AddMeal.ts';
import { ImportCatalog } from './ImportCatalog.ts';

describe('ImportCatalog', () => {
  let meals: InMemoryMealRepository;
  let ingredients: InMemoryIngredientRepository;
  let importCatalog: ImportCatalog;

  beforeEach(() => {
    meals = new InMemoryMealRepository();
    ingredients = new InMemoryIngredientRepository();
    importCatalog = new ImportCatalog(meals, ingredients);
  });

  const storedMealNames = async () => (await meals.findAll()).map((meal) => meal.name.value);
  const storedIngredientNames = async () => (await ingredients.findAll()).map((ingredient) => ingredient.name.value);

  it('rejects a catalog that already has meals and leaves it as it was', async () => {
    await new AddMeal(meals, ingredients).run({ name: 'Pizza', category: 'red' });

    await expect(
      importCatalog.run([{ name: 'Lentejas', category: 'green', ingredients: ['Chorizo'] }]),
    ).rejects.toThrow(CatalogNotEmptyError);
    expect(await storedMealNames()).toEqual(['Pizza']);
    expect(await storedIngredientNames()).toEqual([]);
  });

  it('rejects a catalog that already has ingredients', async () => {
    await ingredients.save(Ingredient.from({ id: crypto.randomUUID(), name: 'Sal' }));

    await expect(importCatalog.run([{ name: 'Lentejas', category: 'green', ingredients: [] }])).rejects.toThrow(
      CatalogNotEmptyError,
    );
    expect(await storedMealNames()).toEqual([]);
  });

  it('rejects entries still marked for review, naming them all, and imports nothing', async () => {
    await expect(
      importCatalog.run([
        { name: 'Fajitas', category: 'blue', ingredients: [], review: 'category guessed' },
        { name: 'Lomo', category: 'blue', ingredients: [] },
        { name: 'Pasta de colores', category: 'blue', ingredients: [], review: 'category guessed' },
      ]),
    ).rejects.toThrow(new ImportEntryToReviewError(['Fajitas', 'Pasta de colores']));
    expect(await storedMealNames()).toEqual([]);
  });

  it('imports meals as active with the default placement', async () => {
    await importCatalog.run([{ name: 'Lentejas', category: 'green', ingredients: [] }]);

    const [meal] = await meals.findAll();
    expect(meal?.active).toBe(true);
    expect(meal?.placement).toEqual(Placement.default());
  });

  it('creates a shared ingredient once, whatever its case, and lists it in both meals', async () => {
    const counts = await importCatalog.run([
      { name: 'Lentejas', category: 'green', ingredients: ['Chorizo'] },
      { name: 'Cocido', category: 'red', ingredients: ['chorizo', 'Garbanzos'] },
    ]);

    expect(counts).toEqual({ meals: 2, ingredients: 2 });
    expect(await storedIngredientNames()).toEqual(['Chorizo', 'Garbanzos']);
    const [lentejas, cocido] = await meals.findAll();
    expect(cocido?.ingredientIds[0]?.value).toBe(lentejas?.ingredientIds[0]?.value);
  });

  it.each([
    ['a repeated meal name', [{ name: 'Sopa' }, { name: 'sopa' }], MealNameAlreadyInCatalogError],
    ['an invalid category', [{ name: 'Sopa' }, { name: 'Paella', category: 'yellow' }], InvalidCategoryError],
    ['an empty name', [{ name: 'Sopa' }, { name: '  ' }], MealNameRequiredError],
    [
      'an ingredient listed twice',
      [{ name: 'Sopa' }, { name: 'Paella', ingredients: ['Arroz', 'arroz'] }],
      DuplicateIngredientError,
    ],
  ])('rejects the whole import for %s and saves nothing', async (_label, partial, error) => {
    const entries = partial.map((entry) => ({ category: 'green', ingredients: ['Sal'], ...entry }));

    await expect(importCatalog.run(entries)).rejects.toThrow(error);
    expect(await storedMealNames()).toEqual([]);
    expect(await storedIngredientNames()).toEqual([]);
  });

  it('names the ingredient and the meal when an ingredient is listed twice', async () => {
    await expect(
      importCatalog.run([{ name: 'Paella', category: 'blue', ingredients: ['Arroz', 'Gambas', 'arroz'] }]),
    ).rejects.toThrow('The ingredient "arroz" is listed twice in "Paella"');
  });
});
