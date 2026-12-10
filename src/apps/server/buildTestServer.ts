import { migrateCatalog } from '../../contexts/catalog/infrastructure/migrateCatalog.ts';
import { openDatabase } from '../../platform/sqlite/openDatabase.ts';
import { buildServer } from './buildServer.ts';

export function buildTestServer(options: { webRoot?: string } = {}) {
  const database = openDatabase(':memory:');
  migrateCatalog(database);
  return { database, server: buildServer({ ...options, database, logger: false }) };
}
