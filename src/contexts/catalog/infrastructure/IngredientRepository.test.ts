import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Database } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { openDatabase } from '../../../platform/sqlite/openDatabase.ts';
import { Ingredient } from '../domain/Ingredient.ts';
import { IngredientName } from '../domain/IngredientName.ts';
import { IngredientNameAlreadyInListError } from '../domain/IngredientNameAlreadyInListError.ts';
import type { IngredientRepository } from '../domain/IngredientRepository.ts';
import { InMemoryIngredientRepository } from './InMemoryIngredientRepository.ts';
import { migrateCatalog } from './migrateCatalog.ts';
import { SqliteIngredientRepository } from './SqliteIngredientRepository.ts';

const ingredient = (name: string) => Ingredient.add(IngredientName.from(name));

let directory: string;
let database: Database;

const openSqliteRepository = () => {
  database = openDatabase(join(directory, 'meals.db'));
  migrateCatalog(database);
  return new SqliteIngredientRepository(database);
};

beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), 'ingredients-'));
});

afterEach(() => {
  if (database?.isOpen) database.close();
  rmSync(directory, { recursive: true });
});

describe.each<[string, () => IngredientRepository]>([
  ['InMemoryIngredientRepository', () => new InMemoryIngredientRepository()],
  ['SqliteIngredientRepository', openSqliteRepository],
])('%s', (_, create) => {
  let repository: IngredientRepository;

  beforeEach(() => {
    repository = create();
  });

  it('finds a saved ingredient in the list and by id', async () => {
    const saved = ingredient('Limón');

    await repository.save(saved);

    expect(await repository.findAll()).toEqual([saved]);
    expect(await repository.findById(saved.id)).toEqual(saved);
  });

  it('finds nothing for an unknown id', async () => {
    expect(await repository.findById(ingredient('Limón').id)).toBeUndefined();
  });

  it('updates an ingredient saved again', async () => {
    const stored = ingredient('Tomate');
    await repository.save(stored);
    const renamed = stored.rename(IngredientName.from('Tomate triturado'));

    await repository.save(renamed);

    expect(await repository.findAll()).toEqual([renamed]);
  });

  it('forgets a removed ingredient and keeps the others', async () => {
    const removed = ingredient('Limón');
    const kept = ingredient('Ajo');
    await repository.save(removed);
    await repository.save(kept);

    await repository.remove(removed.id);

    expect(await repository.findAll()).toEqual([kept]);
    expect(await repository.findById(removed.id)).toBeUndefined();
  });

  it('knows when a name is taken by another ingredient, not by itself', async () => {
    const stored = ingredient('Limón');
    await repository.save(stored);

    expect(await repository.isNameTakenByAnotherIngredient(ingredient('limon'))).toBe(true);
    expect(await repository.isNameTakenByAnotherIngredient(ingredient('Lima'))).toBe(false);
    expect(await repository.isNameTakenByAnotherIngredient(stored.rename(IngredientName.from('LIMON')))).toBe(false);
  });
});

describe('SqliteIngredientRepository across restarts', () => {
  it('keeps every added ingredient', async () => {
    const saved = ingredient('Ajo');
    await openSqliteRepository().save(saved);
    database.close();

    expect(await openSqliteRepository().findAll()).toEqual([saved]);
  });
});

describe('SqliteIngredientRepository safety net', () => {
  it('reports a name taken by another ingredient at the same moment as already in the list', async () => {
    const repository = openSqliteRepository();
    await repository.save(ingredient('Limón'));

    await expect(repository.save(ingredient('limon'))).rejects.toThrow(IngredientNameAlreadyInListError);
    expect(await repository.findAll()).toHaveLength(1);
  });
});
