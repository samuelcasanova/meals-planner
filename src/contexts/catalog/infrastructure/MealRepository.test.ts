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
import { InMemoryMealRepository } from './InMemoryMealRepository.ts';
import { migrateCatalog } from './migrateCatalog.ts';
import { SqliteMealRepository } from './SqliteMealRepository.ts';

const meal = (name: string) => Meal.add(MealName.from(name), Category.from('red'));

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
    const saved = meal('Salmón al horno');

    await repository.save(saved);

    expect(await repository.findAll()).toEqual([saved]);
  });

  it('knows which name keys are taken', async () => {
    await repository.save(meal('Salmón al horno'));

    expect(await repository.existsWithNameKey(MealName.from('SALMON al horno').key)).toBe(true);
    expect(await repository.existsWithNameKey(MealName.from('Salmón').key)).toBe(false);
  });

  it('refuses a second meal with the same name key', async () => {
    await repository.save(meal('Salmón al horno'));

    await expect(repository.save(meal('salmon al horno'))).rejects.toThrow(MealNameAlreadyInCatalogError);
    expect(await repository.findAll()).toHaveLength(1);
  });

  it.each(['Lentejas', 'Lentejas estofadas'])('updates a stored meal saved again as "%s"', async (name) => {
    const stored = meal('Lentejas');
    await repository.save(stored);
    const updated = Meal.from({ id: stored.id.value, name, category: 'green', active: false });

    await repository.save(updated);

    expect(await repository.findAll()).toEqual([updated]);
  });

  it('refuses an update that takes the name of another meal', async () => {
    const lentils = meal('Lentejas');
    const paella = meal('Paella');
    await repository.save(lentils);
    await repository.save(paella);
    const renamed = Meal.from({ id: paella.id.value, name: 'lentejas', category: 'red', active: true });

    await expect(repository.save(renamed)).rejects.toThrow(MealNameAlreadyInCatalogError);
    expect(await repository.findAll()).toEqual([lentils, paella]);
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
