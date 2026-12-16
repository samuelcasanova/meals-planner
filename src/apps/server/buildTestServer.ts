import { migrateCatalog } from '../../contexts/catalog/infrastructure/migrateCatalog.ts';
import { migratePlanning } from '../../contexts/planning/infrastructure/migratePlanning.ts';
import { migrateShopping } from '../../contexts/shopping/infrastructure/migrateShopping.ts';
import { openDatabase } from '../../platform/sqlite/openDatabase.ts';
import { buildServer } from './buildServer.ts';

export function buildTestServer(options: Partial<Parameters<typeof buildServer>[0]> = {}) {
  const database = openDatabase(':memory:');
  migrateCatalog(database);
  migratePlanning(database);
  migrateShopping(database);
  return { database, server: buildServer({ ...options, database, logger: false }) };
}
