import type { Database } from 'node:sqlite';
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

const toMeal = (row: MealRow): Meal =>
  Meal.from({
    id: row.id,
    name: row.name,
    category: row.category,
    active: row.active === 1,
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
    const { placement } = meal;
    try {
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
    } catch (error) {
      if (isUniqueViolation(error)) throw new MealNameAlreadyInCatalogError(meal.name.value);
      throw error;
    }
  }

  async findById(id: MealId): Promise<Meal | undefined> {
    const row = this.database.prepare(`SELECT ${columns} FROM meals WHERE id = ?`).get(id.value);
    return row === undefined ? undefined : toMeal(row as unknown as MealRow);
  }

  async findAll(): Promise<Meal[]> {
    const rows = this.database.prepare(`SELECT ${columns} FROM meals`).all();
    return (rows as unknown as MealRow[]).map(toMeal);
  }

  async isNameTakenByAnotherMeal(meal: Meal): Promise<boolean> {
    const query = this.database.prepare('SELECT 1 FROM meals WHERE name_key = ? AND id <> ?');
    return query.get(meal.name.key, meal.id.value) !== undefined;
  }
}
