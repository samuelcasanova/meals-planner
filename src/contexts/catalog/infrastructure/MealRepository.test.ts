import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Database } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { openDatabase } from '../../../platform/sqlite/openDatabase.ts';
import { Category } from '../domain/Category.ts';
import { Meal } from '../domain/Meal.ts';
import { MealName } from '../domain/MealName.ts';
import { MealNameAlreadyInCatalogError } from '../domain/MealNameAlreadyInCatalogError.ts';
import type { MealRepository } from '../domain/MealRepository.ts';
import { Placement } from '../domain/Placement.ts';
import { InMemoryMealRepository } from './InMemoryMealRepository.ts';
import { migrateCatalog } from './migrateCatalog.ts';
import { SqliteMealRepository } from './SqliteMealRepository.ts';

const meal = (name: string, placement = Placement.default()) =>
  Meal.add({ name: MealName.from(name), category: Category.from('red'), placement });

const dinnerOnFridaysInWinter = Placement.from({
  mealtimes: ['dinner'],
  weekdays: ['friday'],
  season: [1, 2, 12],
  repeatGap: 8,
});

let directory: string;
let database: Database;

const openSqliteRepository = () => {
  database = openDatabase(join(directory, 'meals.db'));
  migrateCatalog(database);
  return new SqliteMealRepository(database);
};

beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), 'meals-'));
});

afterEach(() => {
  if (database?.isOpen) database.close();
  rmSync(directory, { recursive: true });
});

describe.each<[string, () => MealRepository]>([
  ['InMemoryMealRepository', () => new InMemoryMealRepository()],
  ['SqliteMealRepository', openSqliteRepository],
])('%s', (_, create) => {
  let repository: MealRepository;

  beforeEach(() => {
    repository = create();
  });

  it('finds nothing in an empty catalog', async () => {
    expect(await repository.findAll()).toEqual([]);
  });

  it('finds a saved meal with all its data', async () => {
    const saved = meal('Salmón al horno', dinnerOnFridaysInWinter);

    await repository.save(saved);

    expect(await repository.findAll()).toEqual([saved]);
    expect(await repository.findById(saved.id)).toEqual(saved);
  });

  it('finds nothing for an unknown id', async () => {
    expect(await repository.findById(meal('Lentejas').id)).toBeUndefined();
  });

  it('updates a meal saved again after an edit', async () => {
    const stored = meal('Lentejas');
    await repository.save(stored);
    const edited = stored.edit({
      name: MealName.from('Lentejas estofadas'),
      category: Category.from('green'),
      placement: dinnerOnFridaysInWinter,
    });

    await repository.save(edited);

    expect(await repository.findAll()).toEqual([edited]);
    expect(await repository.findById(stored.id)).toEqual(edited);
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
      placement: Placement.default(),
    });

    await repository.save(updated);

    expect(await repository.findAll()).toEqual([updated]);
  });
});

describe('SqliteMealRepository across restarts', () => {
  it('keeps every added meal', async () => {
    const saved = meal('Lentejas');
    await openSqliteRepository().save(saved);
    database.close();

    expect(await openSqliteRepository().findAll()).toEqual([saved]);
  });
});

describe('SqliteMealRepository safety net', () => {
  it('reports a name taken by another meal at the same moment as already in the catalog', async () => {
    const repository = openSqliteRepository();
    await repository.save(meal('Salmón al horno'));

    await expect(repository.save(meal('salmon al horno'))).rejects.toThrow(MealNameAlreadyInCatalogError);
    expect(await repository.findAll()).toHaveLength(1);
  });
});
