import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { migrateCatalog } from '../../contexts/catalog/infrastructure/migrateCatalog.ts';
import { migratePlanning } from '../../contexts/planning/infrastructure/migratePlanning.ts';
import { migrateShopping } from '../../contexts/shopping/infrastructure/migrateShopping.ts';
import { openDatabase } from '../../platform/sqlite/openDatabase.ts';
import { buildServer } from './buildServer.ts';

const database = openDatabase(process.env.DATABASE_PATH ?? '/data/meals.db');
migrateCatalog(database);
migratePlanning(database);
migrateShopping(database);

const builtWeb = fileURLToPath(new URL('../web/dist', import.meta.url));
const server = buildServer({ database, logger: true, webRoot: existsSync(builtWeb) ? builtWeb : undefined });

for (const signal of ['SIGTERM', 'SIGINT']) {
  process.once(signal, () => void server.close());
}

await server.listen({ port: Number(process.env.PORT ?? 3000), host: '0.0.0.0' });
