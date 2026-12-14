import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Database } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { migrateCatalog } from '../../contexts/catalog/infrastructure/migrateCatalog.ts';
import { importCatalogFile } from './importCatalogFile.ts';

describe('importCatalogFile', () => {
  let directory: string;
  let database: Database;

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'import-'));
    database = new Database(join(directory, 'meals.db'));
  });

  afterEach(() => {
    database.close();
    rmSync(directory, { recursive: true, force: true });
  });

  const seedFile = (entries: unknown) => {
    const path = join(directory, 'meals.json');
    writeFileSync(path, JSON.stringify(entries));
    return path;
  };
  const count = (table: string) => (database.prepare(`SELECT count(*) AS n FROM ${table}`).get() as { n: number }).n;

  it('imports the file and reports the counts', async () => {
    const path = seedFile([
      { name: 'Lentejas', category: 'green', ingredients: ['Chorizo'] },
      { name: 'Cocido', category: 'red', ingredients: ['chorizo'] },
    ]);

    expect(await importCatalogFile(database, path)).toEqual({ meals: 2, ingredients: 1 });
    expect(count('meals')).toBe(2);
    expect(count('ingredients')).toBe(1);
  });

  it('rolls everything back when a save fails part-way', async () => {
    const path = seedFile([
      { name: 'Lentejas', category: 'green', ingredients: ['Chorizo'] },
      { name: 'Boom', category: 'red', ingredients: [] },
    ]);
    migrateCatalog(database);
    database.exec(
      `CREATE TRIGGER fail_on_boom BEFORE INSERT ON meals WHEN NEW.name = 'Boom' BEGIN SELECT RAISE(ABORT, 'boom'); END`,
    );

    await expect(importCatalogFile(database, path)).rejects.toThrow('boom');
    expect(count('meals')).toBe(0);
    expect(count('ingredients')).toBe(0);
  });

  it('rejects a file with the wrong shape before touching the database', async () => {
    await expect(importCatalogFile(database, seedFile([{ name: 'Lentejas' }]))).rejects.toThrow();
  });

  it('rejects entries still marked for review', async () => {
    const path = seedFile([{ name: 'Fajitas', category: 'blue', ingredients: [], review: 'guessed' }]);

    await expect(importCatalogFile(database, path)).rejects.toThrow('Fajitas');
    expect(count('meals')).toBe(0);
  });
});
