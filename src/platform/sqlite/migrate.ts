import { readdirSync, readFileSync } from 'node:fs';
import { join, parse } from 'node:path';
import type { Database } from 'node:sqlite';
import { transaction } from './transaction.ts';

export function migrate(database: Database, context: string, directory: string): void {
  database.exec(`CREATE TABLE IF NOT EXISTS schema_migrations (
    context TEXT NOT NULL,
    version TEXT NOT NULL,
    PRIMARY KEY (context, version)
  ) STRICT`);

  const isApplied = database.prepare('SELECT 1 FROM schema_migrations WHERE context = ? AND version = ?');
  const record = database.prepare('INSERT INTO schema_migrations (context, version) VALUES (?, ?)');
  const files = readdirSync(directory)
    .filter((file) => file.endsWith('.sql'))
    .sort();

  for (const file of files) {
    const version = parse(file).name;
    if (isApplied.get(context, version)) continue;

    transaction(database, () => {
      database.exec(readFileSync(join(directory, file), 'utf8'));
      record.run(context, version);
    });
  }
}
