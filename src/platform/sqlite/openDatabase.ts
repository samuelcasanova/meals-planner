import { Database } from 'node:sqlite';

export function openDatabase(path: string): Database {
  const database = new Database(path);
  database.exec('PRAGMA journal_mode=WAL');
  return database;
}
