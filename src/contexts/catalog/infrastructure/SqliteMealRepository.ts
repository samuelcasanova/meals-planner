import type { Database } from 'node:sqlite';
import { transaction } from '../../../platform/sqlite/transaction.ts';
import type { IngredientId } from '../../shared-kernel/IngredientId.ts';
import type { MealId } from '../../shared-kernel/MealId.ts';
import { Meal } from '../domain/Meal.ts';
import { MealNameAlreadyInCatalogError } from '../domain/MealNameAlreadyInCatalogError.ts';
import type { MealRepository } from '../domain/MealRepository.ts';
import { isUniqueViolation } from './isUniqueViolation.ts';

interface MealRow {
  id: string;
  name: string;
  category: string;
  active: number;
  mealtimes: string;
  weekdays: string;
  season: string;
  repeat_gap: number;
}

const columns = 'id, name, category, active, mealtimes, weekdays, season, repeat_gap';

const toMeal = (row: MealRow, ingredientIds: string[]): Meal =>
  Meal.from({
    id: row.id,
    name: row.name,
    category: row.category,
    active: row.active === 1,
    ingredientIds,
    placement: {
      mealtimes: JSON.parse(row.mealtimes),
      weekdays: JSON.parse(row.weekdays),
      season: JSON.parse(row.season),
      repeatGap: row.repeat_gap,
    },
  });

export class SqliteMealRepository implements MealRepository {
  private readonly database: Database;

  constructor(database: Database) {
    this.database = database;
  }

  async save(meal: Meal): Promise<void> {
    const upsert = this.database.prepare(`
      INSERT INTO meals (id, name, name_key, category, active, mealtimes, weekdays, season, repeat_gap)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT (id) DO UPDATE SET
        name = excluded.name,
        name_key = excluded.name_key,
        category = excluded.category,
        active = excluded.active,
        mealtimes = excluded.mealtimes,
        weekdays = excluded.weekdays,
        season = excluded.season,
        repeat_gap = excluded.repeat_gap
    `);
    const dropLinks = this.database.prepare('DELETE FROM meal_ingredients WHERE meal_id = ?');
    const addLink = this.database.prepare(
      'INSERT INTO meal_ingredients (meal_id, ingredient_id, position) VALUES (?, ?, ?)',
    );
    const { placement } = meal;
    try {
      transaction(this.database, () => {
        upsert.run(
          meal.id.value,
          meal.name.value,
          meal.name.key,
          meal.category.value,
          Number(meal.active),
          JSON.stringify(placement.mealtimes),
          JSON.stringify(placement.weekdays),
          JSON.stringify(placement.season),
          placement.repeatGap,
        );
        dropLinks.run(meal.id.value);
        meal.ingredientIds.forEach((ingredientId, position) => {
          addLink.run(meal.id.value, ingredientId.value, position);
        });
      });
    } catch (error) {
      if (isUniqueViolation(error)) throw new MealNameAlreadyInCatalogError(meal.name.value);
      throw error;
    }
  }

  async remove(id: MealId): Promise<void> {
    const dropLinks = this.database.prepare('DELETE FROM meal_ingredients WHERE meal_id = ?');
    const dropMeal = this.database.prepare('DELETE FROM meals WHERE id = ?');
    transaction(this.database, () => {
      dropLinks.run(id.value);
      dropMeal.run(id.value);
    });
  }

  async findById(id: MealId): Promise<Meal | undefined> {
    const row = this.database.prepare(`SELECT ${columns} FROM meals WHERE id = ?`).get(id.value);
    if (row === undefined) return undefined;

    const links = this.database
      .prepare('SELECT ingredient_id FROM meal_ingredients WHERE meal_id = ? ORDER BY position')
      .all(id.value) as unknown as { ingredient_id: string }[];
    return toMeal(
      row as unknown as MealRow,
      links.map((link) => link.ingredient_id),
    );
  }

  async findAll(): Promise<Meal[]> {
    const rows = this.database.prepare(`SELECT ${columns} FROM meals`).all() as unknown as MealRow[];
    const links = this.database
      .prepare('SELECT meal_id, ingredient_id FROM meal_ingredients ORDER BY position')
      .all() as unknown as { meal_id: string; ingredient_id: string }[];

    const ingredientIdsByMeal = Map.groupBy(links, (link) => link.meal_id);
    return rows.map((row) =>
      toMeal(
        row,
        (ingredientIdsByMeal.get(row.id) ?? []).map((link) => link.ingredient_id),
      ),
    );
  }

  async isNameTakenByAnotherMeal(meal: Meal): Promise<boolean> {
    const query = this.database.prepare('SELECT 1 FROM meals WHERE name_key = ? AND id <> ?');
    return query.get(meal.name.key, meal.id.value) !== undefined;
  }

  async isIngredientListed(id: IngredientId): Promise<boolean> {
    return this.database.prepare('SELECT 1 FROM meal_ingredients WHERE ingredient_id = ?').get(id.value) !== undefined;
  }
}
