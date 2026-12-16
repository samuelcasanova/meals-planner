import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Database } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { openDatabase } from '../../../platform/sqlite/openDatabase.ts';
import type { IngredientId } from '../../shared-kernel/IngredientId.ts';
import { Category } from '../domain/Category.ts';
import { Ingredient } from '../domain/Ingredient.ts';
import { IngredientName } from '../domain/IngredientName.ts';
import type { IngredientRepository } from '../domain/IngredientRepository.ts';
import { Meal } from '../domain/Meal.ts';
import { MealName } from '../domain/MealName.ts';
import { MealNameAlreadyInCatalogError } from '../domain/MealNameAlreadyInCatalogError.ts';
import type { MealRepository } from '../domain/MealRepository.ts';
import { Placement } from '../domain/Placement.ts';
import { InMemoryIngredientRepository } from './InMemoryIngredientRepository.ts';
import { InMemoryMealRepository } from './InMemoryMealRepository.ts';
import { migrateCatalog } from './migrateCatalog.ts';
import { SqliteIngredientRepository } from './SqliteIngredientRepository.ts';
import { SqliteMealRepository } from './SqliteMealRepository.ts';

const meal = (name: string, placement = Placement.default(), ingredientIds: IngredientId[] = []) =>
  Meal.add({ name: MealName.from(name), category: Category.from('red'), ingredientIds, placement });

interface Repositories {
  meals: MealRepository;
  ingredients: IngredientRepository;
}

async function listedIngredients(ingredients: IngredientRepository, ...names: string[]) {
  const saved = names.map((name) => Ingredient.add(IngredientName.from(name)));
  for (const ingredient of saved) await ingredients.save(ingredient);
  return saved.map((ingredient) => ingredient.id);
}

const dinnerOnFridaysInWinter = Placement.from({
  mealtimes: ['dinner'],
  weekdays: ['friday'],
  season: [1, 2, 12],
  repeatGap: 8,
  fixed: false,
});

const fixedToSundayDinner = Placement.from({
  mealtimes: ['dinner'],
  weekdays: ['sunday'],
  season: [],
  repeatGap: 1,
  fixed: true,
});

let directory: string;
let database: Database;

const openSqliteRepositories = (): Repositories => {
  database = openDatabase(join(directory, 'meals.db'));
  migrateCatalog(database);
  return { meals: new SqliteMealRepository(database), ingredients: new SqliteIngredientRepository(database) };
};

beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), 'meals-'));
});

afterEach(() => {
  if (database?.isOpen) database.close();
  rmSync(directory, { recursive: true });
});

describe.each<[string, () => Repositories]>([
  [
    'InMemoryMealRepository',
    () => ({ meals: new InMemoryMealRepository(), ingredients: new InMemoryIngredientRepository() }),
  ],
  ['SqliteMealRepository', openSqliteRepositories],
])('%s', (_, create) => {
  let repository: MealRepository;
  let ingredients: IngredientRepository;

  beforeEach(() => {
    ({ meals: repository, ingredients } = create());
  });

  it('finds nothing in an empty catalog', async () => {
    expect(await repository.findAll()).toEqual([]);
  });

  it('finds a saved meal with all its data', async () => {
    const listed = await listedIngredients(ingredients, 'Salmón', 'Limón', 'Eneldo');
    const saved = meal('Salmón al horno', dinnerOnFridaysInWinter, [listed[2]!, listed[0]!, listed[1]!]);

    await repository.save(saved);

    expect(await repository.findAll()).toEqual([saved]);
    expect(await repository.findById(saved.id)).toEqual(saved);
  });

  it('finds nothing for an unknown id', async () => {
    expect(await repository.findById(meal('Lentejas').id)).toBeUndefined();
  });

  it('updates a meal saved again after an edit, replacing its ingredients', async () => {
    const [onion, tomato, garlic] = await listedIngredients(ingredients, 'Cebolla', 'Tomate', 'Ajo');
    const stored = meal('Lentejas', Placement.default(), [onion!, tomato!]);
    await repository.save(stored);
    const edited = stored.edit({
      name: MealName.from('Lentejas estofadas'),
      category: Category.from('green'),
      ingredientIds: [garlic!, tomato!],
      placement: dinnerOnFridaysInWinter,
    });

    await repository.save(edited);

    expect(await repository.findAll()).toEqual([edited]);
    expect(await repository.findById(stored.id)).toEqual(edited);
  });

  it('keeps a meal fixed on the first save and when saved again', async () => {
    const stored = meal('Pizza', fixedToSundayDinner);

    await repository.save(stored);
    expect(await repository.findById(stored.id)).toEqual(stored);

    const unfixed = stored.edit({ ...stored, placement: Placement.default() });
    await repository.save(unfixed);
    expect(await repository.findById(stored.id)).toEqual(unfixed);

    await repository.save(stored);
    expect(await repository.findAll()).toEqual([stored]);
  });

  it('lists the ingredients of a meal with no ingredients as empty', async () => {
    const saved = meal('Ensalada');
    await repository.save(saved);

    expect((await repository.findById(saved.id))?.ingredientIds).toEqual([]);
  });

  it('knows which ingredients any meal lists, active or not', async () => {
    const [onion, tomato] = await listedIngredients(ingredients, 'Cebolla', 'Tomate');
    const stored = meal('Lentejas', Placement.default(), [onion!]);
    await repository.save(stored);

    expect(await repository.isIngredientListed(onion!)).toBe(true);
    expect(await repository.isIngredientListed(tomato!)).toBe(false);
  });

  it('stops listing an ingredient once the meal drops it', async () => {
    const [onion] = await listedIngredients(ingredients, 'Cebolla');
    const stored = meal('Lentejas', Placement.default(), [onion!]);
    await repository.save(stored);

    await repository.save(stored.edit({ ...stored, ingredientIds: [] }));

    expect(await repository.isIngredientListed(onion!)).toBe(false);
  });

  it('removes a meal and its ingredient links, and keeps the ingredients', async () => {
    const [onion, tomato] = await listedIngredients(ingredients, 'Cebolla', 'Tomate');
    const removed = meal('Lentejas', Placement.default(), [onion!, tomato!]);
    const kept = meal('Tortilla', Placement.default(), [onion!]);
    await repository.save(removed);
    await repository.save(kept);

    await repository.remove(removed.id);

    expect(await repository.findById(removed.id)).toBeUndefined();
    expect(await repository.findAll()).toEqual([kept]);
    expect(await repository.isIngredientListed(tomato!)).toBe(false);
    expect(await repository.isIngredientListed(onion!)).toBe(true);
    expect(await ingredients.findById(tomato!)).toBeDefined();
  });

  it('frees the name of a removed meal', async () => {
    const removed = meal('Lentejas');
    await repository.save(removed);
    await repository.remove(removed.id);

    expect(await repository.isNameTakenByAnotherMeal(meal('Lentejas'))).toBe(false);
  });

  it('removes nothing for an unknown id', async () => {
    const stored = meal('Lentejas');
    await repository.save(stored);

    await repository.remove(meal('Tortilla').id);

    expect(await repository.findAll()).toEqual([stored]);
  });

  it('knows when a name is taken by another meal, not by itself', async () => {
    const stored = meal('Salmón al horno');
    await repository.save(stored);
    const respelled = stored.edit({ ...stored, name: MealName.from('SALMON al horno') });

    expect(await repository.isNameTakenByAnotherMeal(meal('SALMON al horno'))).toBe(true);
    expect(await repository.isNameTakenByAnotherMeal(meal('Salmón'))).toBe(false);
    expect(await repository.isNameTakenByAnotherMeal(respelled)).toBe(false);
  });

  it.each(['Lentejas', 'Lentejas estofadas'])('updates a stored meal saved again as "%s"', async (name) => {
    const stored = meal('Lentejas');
    await repository.save(stored);
    const updated = Meal.from({
      id: stored.id.value,
      name,
      category: 'green',
      active: false,
      ingredientIds: [],
      placement: Placement.default(),
    });

    await repository.save(updated);

    expect(await repository.findAll()).toEqual([updated]);
  });
});

describe('SqliteMealRepository across restarts', () => {
  it('keeps every added meal with its ingredients in order', async () => {
    const first = openSqliteRepositories();
    const [onion, tomato] = await listedIngredients(first.ingredients, 'Cebolla', 'Tomate');
    const saved = meal('Lentejas', Placement.default(), [tomato!, onion!]);
    await first.meals.save(saved);
    database.close();

    expect(await openSqliteRepositories().meals.findAll()).toEqual([saved]);
  });
});

describe('SqliteMealRepository safety net', () => {
  it('reports a name taken by another meal at the same moment as already in the catalog', async () => {
    const { meals } = openSqliteRepositories();
    await meals.save(meal('Salmón al horno'));

    await expect(meals.save(meal('salmon al horno'))).rejects.toThrow(MealNameAlreadyInCatalogError);
    expect(await meals.findAll()).toHaveLength(1);
  });

  it('refuses an ingredient id that is not in the list and saves nothing of the meal', async () => {
    const { meals } = openSqliteRepositories();
    const missing = Ingredient.add(IngredientName.from('Fantasma')).id;

    await expect(meals.save(meal('Lentejas', Placement.default(), [missing]))).rejects.toThrow(/FOREIGN KEY/);
    expect(await meals.findAll()).toEqual([]);
  });

  it('refuses to delete an ingredient a meal lists', async () => {
    const { meals, ingredients } = openSqliteRepositories();
    const [onion] = await listedIngredients(ingredients, 'Cebolla');
    await meals.save(meal('Lentejas', Placement.default(), [onion!]));

    expect(() => database.prepare('DELETE FROM ingredients WHERE id = ?').run(onion!.value)).toThrow(/FOREIGN KEY/);
  });
});
