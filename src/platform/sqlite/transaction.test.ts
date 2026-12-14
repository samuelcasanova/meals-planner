import { Database } from 'node:sqlite';
import { beforeEach, describe, expect, it } from 'vitest';
import { inTransaction, transaction } from './transaction.ts';

describe('transaction', () => {
  let database: Database;

  beforeEach(() => {
    database = new Database(':memory:');
    database.exec('CREATE TABLE item (name TEXT)');
  });

  const insert = (name: string) => database.prepare('INSERT INTO item (name) VALUES (?)').run(name);
  const names = () =>
    database
      .prepare('SELECT name FROM item')
      .all()
      .map((row) => row.name);

  it('commits what the work wrote', () => {
    transaction(database, () => insert('a'));

    expect(names()).toEqual(['a']);
  });

  it('rolls back when the work throws', () => {
    expect(() =>
      transaction(database, () => {
        insert('a');
        throw new Error('boom');
      }),
    ).toThrow('boom');

    expect(names()).toEqual([]);
  });

  it('joins an open transaction, so the outer one decides', async () => {
    await expect(
      inTransaction(database, async () => {
        transaction(database, () => insert('a'));
        await Promise.resolve();
        transaction(database, () => insert('b'));
        throw new Error('boom');
      }),
    ).rejects.toThrow('boom');

    expect(names()).toEqual([]);
  });

  it('commits an async transaction once the work resolves', async () => {
    await inTransaction(database, async () => {
      await Promise.resolve();
      transaction(database, () => insert('a'));
    });

    expect(database.isTransaction).toBe(false);
    expect(names()).toEqual(['a']);
  });
});
