import type { Database } from 'node:sqlite';
import { readFile } from 'node:fs/promises';
import { z } from 'zod';
import { ImportCatalog } from '../../contexts/catalog/application/ImportCatalog.ts';
import { migrateCatalog } from '../../contexts/catalog/infrastructure/migrateCatalog.ts';
import { SqliteIngredientRepository } from '../../contexts/catalog/infrastructure/SqliteIngredientRepository.ts';
import { SqliteMealRepository } from '../../contexts/catalog/infrastructure/SqliteMealRepository.ts';
import { inTransaction } from '../../platform/sqlite/transaction.ts';

const seedSchema = z.array(
  z.object({
    name: z.string(),
    category: z.string(),
    ingredients: z.array(z.string()),
    review: z.string().optional(),
  }),
);

export async function importCatalogFile(
  database: Database,
  path: string,
): Promise<{ meals: number; ingredients: number }> {
  const entries = seedSchema.parse(JSON.parse(await readFile(path, 'utf8')));
  migrateCatalog(database);
  const importCatalog = new ImportCatalog(new SqliteMealRepository(database), new SqliteIngredientRepository(database));
  return inTransaction(database, () => importCatalog.run(entries));
}
