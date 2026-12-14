import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Database } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { migrate } from './migrate.ts';
import { openDatabase } from './openDatabase.ts';
import { transaction } from './transaction.ts';

describe('SQLite platform', () => {
  let directory: string;
  let database: Database;

  const open = () => openDatabase(join(directory, 'meals.db'));
  const migration = (file: string, sql: string) => writeFileSync(join(directory, file), sql);
  const rows = (sql: string) =>
    database
      .prepare(sql)
      .all()
      .map((row) => ({ ...row }));

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'meals-'));
    database = open();
  });

  afterEach(() => {
    if (database.isOpen) database.close();
    rmSync(directory, { recursive: true });
  });

  it('opens the database in WAL mode', () => {
    expect(rows('PRAGMA journal_mode')).toEqual([{ journal_mode: 'wal' }]);
  });

  it('applies each migration once, in version order, across restarts', () => {
    migration('0002-fill.sql', "INSERT INTO things VALUES ('one');");
    migration('0001-create.sql', 'CREATE TABLE things (name TEXT);');

    migrate(database, 'catalog', directory);
    database.close();
    database = open();
    migrate(database, 'catalog', directory);

    expect(rows('SELECT name FROM things')).toEqual([{ name: 'one' }]);
  });

  it('records versions per context', () => {
    migration('0001-create.sql', 'CREATE TABLE IF NOT EXISTS things (name TEXT);');

    migrate(database, 'catalog', directory);
    migrate(database, 'planning', directory);

    expect(rows('SELECT context, version FROM schema_migrations ORDER BY context')).toEqual([
      { context: 'catalog', version: '0001-create' },
      { context: 'planning', version: '0001-create' },
    ]);
  });

  it('leaves nothing behind when a migration fails', () => {
    migration('0001-broken.sql', 'CREATE TABLE things (name TEXT); INSERT INTO missing VALUES (1);');

    expect(() => migrate(database, 'catalog', directory)).toThrow('missing');
    expect(rows("SELECT name FROM sqlite_master WHERE name = 'things'")).toEqual([]);
    expect(rows('SELECT * FROM schema_migrations')).toEqual([]);
  });

  it('commits a transaction and returns its result', () => {
    database.exec('CREATE TABLE things (name TEXT)');

    const result = transaction(database, () => {
      database.exec("INSERT INTO things VALUES ('one')");
      return 'done';
    });

    expect(result).toBe('done');
    expect(database.isTransaction).toBe(false);
  });
});
