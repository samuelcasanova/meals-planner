import { fileURLToPath } from 'node:url';
import type { Database } from 'node:sqlite';
import { migrate } from '../../../platform/sqlite/migrate.ts';

export function migrateCatalog(database: Database): void {
  migrate(database, 'catalog', fileURLToPath(new URL('./migrations/', import.meta.url)));
}
