import type { Database } from 'node:sqlite';
import { Meal } from '../domain/Meal.ts';
import { MealNameAlreadyInCatalogError } from '../domain/MealNameAlreadyInCatalogError.ts';
import type { MealRepository } from '../domain/MealRepository.ts';

const SQLITE_CONSTRAINT_UNIQUE = 2067;

interface MealRow {
  id: string;
  name: string;
  category: string;
  active: number;
}

export class SqliteMealRepository implements MealRepository {
  private readonly database: Database;

  constructor(database: Database) {
    this.database = database;
  }

  async save(meal: Meal): Promise<void> {
    const upsert = this.database.prepare(`
      INSERT INTO meals (id, name, name_key, category, active) VALUES (?, ?, ?, ?, ?)
      ON CONFLICT (id) DO UPDATE SET
        name = excluded.name,
        name_key = excluded.name_key,
        category = excluded.category,
        active = excluded.active
    `);
    try {
      upsert.run(meal.id.value, meal.name.value, meal.name.key, meal.category.value, Number(meal.active));
    } catch (error) {
      if (isUniqueViolation(error)) throw new MealNameAlreadyInCatalogError(meal.name.value);
      throw error;
    }
  }

  async existsWithNameKey(nameKey: string): Promise<boolean> {
    return this.database.prepare('SELECT 1 FROM meals WHERE name_key = ?').get(nameKey) !== undefined;
  }

  async findAll(): Promise<Meal[]> {
    const rows = this.database.prepare('SELECT id, name, category, active FROM meals').all();
    return (rows as unknown as MealRow[]).map((row) => Meal.from({ ...row, active: row.active === 1 }));
  }
}

function isUniqueViolation(error: unknown): boolean {
  return error instanceof Error && 'errcode' in error && error.errcode === SQLITE_CONSTRAINT_UNIQUE;
}
