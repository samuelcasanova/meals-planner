import { openDatabase } from '../../platform/sqlite/openDatabase.ts';
import { importCatalogFile } from './importCatalogFile.ts';

const path = process.argv[2];
if (!path) {
  console.error('Usage: node src/apps/cli/importCatalog.ts <seed.json>');
  process.exit(2);
}

const database = openDatabase(process.env.DATABASE_PATH ?? '/data/meals.db');
try {
  const counts = await importCatalogFile(database, path);
  console.log(`Imported ${counts.meals} meals and ${counts.ingredients} ingredients`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  database.close();
}
