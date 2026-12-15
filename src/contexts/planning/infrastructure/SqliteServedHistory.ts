import type { Database } from 'node:sqlite';
import type { MealId } from '../../shared-kernel/MealId.ts';
import { WeekId } from '../../shared-kernel/WeekId.ts';
import type { ServedHistory } from '../domain/ServedHistory.ts';

export class SqliteServedHistory implements ServedHistory {
  private readonly database: Database;

  constructor(database: Database) {
    this.database = database;
  }

  async lastServedBefore(week: WeekId): Promise<ReadonlyMap<string, WeekId>> {
    const rows = this.database
      .prepare(
        `SELECT slots.meal_id AS meal_id, MAX(slots.week) AS week
         FROM week_menu_slots slots
         JOIN week_menus menus ON menus.week = slots.week
         WHERE menus.status = 'confirmed' AND slots.week < ? AND slots.meal_id IS NOT NULL
         GROUP BY slots.meal_id`,
      )
      .all(week.value) as unknown as { meal_id: string; week: string }[];
    return new Map(rows.map((row) => [row.meal_id, WeekId.from(row.week)]));
  }

  async isServed(mealId: MealId): Promise<boolean> {
    const row = this.database
      .prepare(
        `SELECT 1 FROM week_menu_slots slots
         JOIN week_menus menus ON menus.week = slots.week
         WHERE menus.status = 'confirmed' AND slots.meal_id = ?`,
      )
      .get(mealId.value);
    return row !== undefined;
  }
}
