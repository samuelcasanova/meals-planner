import { fileURLToPath } from 'node:url';
import type { Database } from 'node:sqlite';
import { migrate } from '../../../platform/sqlite/migrate.ts';

export function migratePlanning(database: Database): void {
  migrate(database, 'planning', fileURLToPath(new URL('./migrations/', import.meta.url)));
}
