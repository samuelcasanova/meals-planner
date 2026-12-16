import type { Database } from 'node:sqlite';
import { transaction } from '../../../platform/sqlite/transaction.ts';
import { WeekId } from '../../shared-kernel/WeekId.ts';
import { WeekNeeds } from '../domain/WeekNeeds.ts';
import type { WeekNeedsRepository } from '../domain/WeekNeedsRepository.ts';

interface MealRow {
  meal_id: string;
  ingredient_ids: string;
  cleared: number;
}

export class SqliteWeekNeedsRepository implements WeekNeedsRepository {
  private readonly database: Database;

  constructor(database: Database) {
    this.database = database;
  }

  async save(needs: WeekNeeds): Promise<void> {
    const dropMeals = this.database.prepare('DELETE FROM week_needs_meals WHERE week = ?');
    const addMeal = this.database.prepare(
      'INSERT INTO week_needs_meals (week, meal_id, ingredient_ids, cleared) VALUES (?, ?, ?, ?)',
    );
    transaction(this.database, () => {
      dropMeals.run(needs.week.value);
      for (const { mealId, ingredientIds, cleared } of needs.meals) {
        const ids = JSON.stringify(ingredientIds.map(({ value }) => value));
        addMeal.run(needs.week.value, mealId.value, ids, Number(cleared));
      }
    });
  }

  async findByWeek(week: WeekId): Promise<WeekNeeds> {
    return this.load(week);
  }

  async findPending(): Promise<WeekNeeds[]> {
    const weeks = this.database
      .prepare('SELECT DISTINCT week FROM week_needs_meals WHERE cleared = 0 ORDER BY week')
      .all() as unknown as { week: string }[];
    return weeks.map(({ week }) => this.load(WeekId.from(week)));
  }

  private load(week: WeekId): WeekNeeds {
    const rows = this.database
      .prepare('SELECT meal_id, ingredient_ids, cleared FROM week_needs_meals WHERE week = ? ORDER BY rowid')
      .all(week.value) as unknown as MealRow[];
    return WeekNeeds.from({
      week: week.value,
      meals: rows.map((row) => ({
        mealId: row.meal_id,
        ingredientIds: JSON.parse(row.ingredient_ids) as string[],
        cleared: row.cleared === 1,
      })),
    });
  }
}
