import { fileURLToPath } from 'node:url';
import type { Database } from 'node:sqlite';
import { migrate } from '../../../platform/sqlite/migrate.ts';

export function migrateShopping(database: Database): void {
  migrate(database, 'shopping', fileURLToPath(new URL('./migrations/', import.meta.url)));
}
