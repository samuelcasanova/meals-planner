import type { Database } from 'node:sqlite';
import type { IngredientId } from '../../shared-kernel/IngredientId.ts';
import { Ingredient } from '../domain/Ingredient.ts';
import { IngredientNameAlreadyInListError } from '../domain/IngredientNameAlreadyInListError.ts';
import type { IngredientRepository } from '../domain/IngredientRepository.ts';
import { isUniqueViolation } from './isUniqueViolation.ts';

interface IngredientRow {
  id: string;
  name: string;
}

export class SqliteIngredientRepository implements IngredientRepository {
  private readonly database: Database;

  constructor(database: Database) {
    this.database = database;
  }

  async save(ingredient: Ingredient): Promise<void> {
    const upsert = this.database.prepare(`
      INSERT INTO ingredients (id, name, name_key) VALUES (?, ?, ?)
      ON CONFLICT (id) DO UPDATE SET name = excluded.name, name_key = excluded.name_key
    `);
    try {
      upsert.run(ingredient.id.value, ingredient.name.value, ingredient.name.key);
    } catch (error) {
      if (isUniqueViolation(error)) throw new IngredientNameAlreadyInListError(ingredient.name.value);
      throw error;
    }
  }

  async findById(id: IngredientId): Promise<Ingredient | undefined> {
    const row = this.database.prepare('SELECT id, name FROM ingredients WHERE id = ?').get(id.value);
    return row === undefined ? undefined : Ingredient.from(row as unknown as IngredientRow);
  }

  async remove(id: IngredientId): Promise<void> {
    this.database.prepare('DELETE FROM ingredients WHERE id = ?').run(id.value);
  }

  async findAll(): Promise<Ingredient[]> {
    const rows = this.database.prepare('SELECT id, name FROM ingredients').all();
    return (rows as unknown as IngredientRow[]).map((row) => Ingredient.from(row));
  }

  async isNameTakenByAnotherIngredient(ingredient: Ingredient): Promise<boolean> {
    const query = this.database.prepare('SELECT 1 FROM ingredients WHERE name_key = ? AND id <> ?');
    return query.get(ingredient.name.key, ingredient.id.value) !== undefined;
  }
}
