import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Database } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { openDatabase } from '../../../platform/sqlite/openDatabase.ts';
import { MealId } from '../../shared-kernel/MealId.ts';
import { WeekId } from '../../shared-kernel/WeekId.ts';
import { WeekMenu } from '../domain/WeekMenu.ts';
import type { WeekMenuRepository } from '../domain/WeekMenuRepository.ts';
import { InMemoryWeekMenuRepository } from './InMemoryWeekMenuRepository.ts';
import { migratePlanning } from './migratePlanning.ts';
import { SqliteWeekMenuRepository } from './SqliteWeekMenuRepository.ts';

const week = WeekId.from('2026-12-21');

let directory: string;
let database: Database;

const openSqliteRepository = (): WeekMenuRepository => {
  database = openDatabase(join(directory, 'meals.db'));
  migratePlanning(database);
  return new SqliteWeekMenuRepository(database);
};

beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), 'planning-'));
});

afterEach(() => {
  if (database?.isOpen) database.close();
  rmSync(directory, { recursive: true });
});

describe.each<[string, () => WeekMenuRepository]>([
  ['InMemoryWeekMenuRepository', () => new InMemoryWeekMenuRepository()],
  ['SqliteWeekMenuRepository', openSqliteRepository],
])('%s', (_, create) => {
  let repository: WeekMenuRepository;

  beforeEach(() => {
    repository = create();
  });

  it('finds nothing for a week without a menu', async () => {
    expect(await repository.findByWeek(week)).toBeUndefined();
  });

  it('finds a menu saved for the first time, unfilled slots included', async () => {
    const menu = WeekMenu.generate(week, new Map([['2026-12-21 lunch', MealId.generate()]]));

    await repository.save(menu);

    expect(await repository.findByWeek(week)).toEqual(menu);
  });

  it('replaces the menu of a week saved again', async () => {
    await repository.save(WeekMenu.generate(week, new Map([['2026-12-21 lunch', MealId.generate()]])));
    const again = WeekMenu.generate(week, new Map([['2026-12-22 dinner', MealId.generate()]]));

    await repository.save(again);

    expect(await repository.findByWeek(week)).toEqual(again);
  });

  it('keeps the menus of other weeks apart', async () => {
    const other = WeekId.from('2026-12-28');
    const menu = WeekMenu.generate(week, new Map());

    await repository.save(menu);

    expect(await repository.findByWeek(other)).toBeUndefined();
  });
});

describe('SqliteWeekMenuRepository safety net', () => {
  it('refuses a meal in two slots of a week', async () => {
    const repository = openSqliteRepository();
    await repository.save(WeekMenu.generate(week, new Map()));
    const insert = database.prepare(
      "INSERT INTO week_menu_slots (week, date, mealtime, meal_id, pinned, empty) VALUES (?, ?, ?, 'm1', 0, 0)",
    );

    expect(() => insert.run(week.value, '2026-12-21', 'lunch')).toThrow(/UNIQUE/);
  });

  it('keeps a menu across restarts', async () => {
    const menu = WeekMenu.generate(week, new Map([['2026-12-21 lunch', MealId.generate()]]));
    await openSqliteRepository().save(menu);
    database.close();

    expect(await openSqliteRepository().findByWeek(week)).toEqual(menu);
  });
});
