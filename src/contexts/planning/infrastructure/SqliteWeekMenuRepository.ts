import type { Database } from 'node:sqlite';
import { transaction } from '../../../platform/sqlite/transaction.ts';
import type { WeekId } from '../../shared-kernel/WeekId.ts';
import { WeekMenu } from '../domain/WeekMenu.ts';
import type { WeekMenuRepository } from '../domain/WeekMenuRepository.ts';

interface SlotRow {
  date: string;
  mealtime: string;
  meal_id: string | null;
  pinned: number;
  empty: number;
}

export class SqliteWeekMenuRepository implements WeekMenuRepository {
  private readonly database: Database;

  constructor(database: Database) {
    this.database = database;
  }

  async save(menu: WeekMenu): Promise<void> {
    const upsert = this.database.prepare(`
      INSERT INTO week_menus (week, status) VALUES (?, ?)
      ON CONFLICT (week) DO UPDATE SET status = excluded.status
    `);
    const dropSlots = this.database.prepare('DELETE FROM week_menu_slots WHERE week = ?');
    const addSlot = this.database.prepare(
      'INSERT INTO week_menu_slots (week, date, mealtime, meal_id, pinned, empty) VALUES (?, ?, ?, ?, ?, ?)',
    );
    transaction(this.database, () => {
      upsert.run(menu.week.value, menu.status);
      dropSlots.run(menu.week.value);
      for (const { ref, state } of menu.slots) {
        const mealId = state.kind === 'meal' ? state.mealId.value : null;
        const pinned = state.kind === 'meal' && state.pinned;
        addSlot.run(menu.week.value, ref.date, ref.mealtime, mealId, Number(pinned), Number(state.kind === 'empty'));
      }
    });
  }

  async findByWeek(week: WeekId): Promise<WeekMenu | undefined> {
    const menu = this.database.prepare('SELECT status FROM week_menus WHERE week = ?').get(week.value) as
      { status: string } | undefined;
    if (menu === undefined) return undefined;

    const rows = this.database
      .prepare('SELECT date, mealtime, meal_id, pinned, empty FROM week_menu_slots WHERE week = ?')
      .all(week.value) as unknown as SlotRow[];
    return WeekMenu.from({
      week: week.value,
      status: menu.status,
      slots: rows.map((row) => ({
        date: row.date,
        mealtime: row.mealtime,
        mealId: row.meal_id,
        pinned: row.pinned === 1,
        empty: row.empty === 1,
      })),
    });
  }
}
