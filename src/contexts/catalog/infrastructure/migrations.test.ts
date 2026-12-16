import { copyFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Database } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { migrate } from '../../../platform/sqlite/migrate.ts';
import { openDatabase } from '../../../platform/sqlite/openDatabase.ts';
import { Placement } from '../domain/Placement.ts';
import { migrateCatalog } from './migrateCatalog.ts';
import { SqliteMealRepository } from './SqliteMealRepository.ts';

const migrations = fileURLToPath(new URL('./migrations/', import.meta.url));

describe('catalog migration 0003, placement', () => {
  let directory: string;
  let database: Database;

  const insertMeal = (id: string, name: string, nameKey: string) =>
    database
      .prepare("INSERT INTO meals (id, name, name_key, category, active) VALUES (?, ?, ?, 'green', 1)")
      .run(id, name, nameKey);

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'catalog-migrations-'));
    for (const file of ['0001-meals.sql', '0002-ingredients.sql']) {
      copyFileSync(join(migrations, file), join(directory, file));
    }
    database = openDatabase(':memory:');
    migrate(database, 'catalog', directory);
    insertMeal(crypto.randomUUID(), 'Lentejas', 'lentejas');
    migrateCatalog(database);
  });

  afterEach(() => {
    database.close();
    rmSync(directory, { recursive: true });
  });

  it('gives a meal stored before placement existed the default placement', async () => {
    const [meal] = await new SqliteMealRepository(database).findAll();

    expect(meal?.name.value).toBe('Lentejas');
    expect(meal?.placement).toEqual(Placement.default());
  });

  it('keeps meal names unique', () => {
    expect(() =>
      database
        .prepare(
          `INSERT INTO meals (id, name, name_key, category, active, mealtimes, weekdays, season, repeat_gap)
           VALUES (?, 'lentejas', 'lentejas', 'green', 1, '[]', '[]', '[]', 2)`,
        )
        .run(crypto.randomUUID()),
    ).toThrow(/UNIQUE/);
  });
});

describe('catalog migration 0005, fixed meals', () => {
  let directory: string;
  let database: Database;
  const mealId = crypto.randomUUID();
  const onionId = crypto.randomUUID();

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'catalog-migrations-'));
    for (const file of [
      '0001-meals.sql',
      '0002-ingredients.sql',
      '0003-meal-placement.sql',
      '0004-meal-ingredients.sql',
    ]) {
      copyFileSync(join(migrations, file), join(directory, file));
    }
    database = openDatabase(':memory:');
    migrate(database, 'catalog', directory);
    database
      .prepare(
        `INSERT INTO meals (id, name, name_key, category, active, mealtimes, weekdays, season, repeat_gap)
         VALUES (?, 'Lentejas', 'lentejas', 'green', 1, '["dinner"]', '["friday"]', '[]', 3)`,
      )
      .run(mealId);
    database.prepare("INSERT INTO ingredients (id, name, name_key) VALUES (?, 'Cebolla', 'cebolla')").run(onionId);
    database
      .prepare('INSERT INTO meal_ingredients (meal_id, ingredient_id, position) VALUES (?, ?, 0)')
      .run(mealId, onionId);
    migrateCatalog(database);
  });

  afterEach(() => {
    database.close();
    rmSync(directory, { recursive: true });
  });

  it('leaves existing meals not fixed and with their ingredients', async () => {
    const [meal] = await new SqliteMealRepository(database).findAll();

    expect(meal?.placement.fixed).toBe(false);
    expect(meal?.placement.repeatGap).toBe(3);
    expect(meal?.ingredientIds.map((id) => id.value)).toEqual([onionId]);
  });
});
