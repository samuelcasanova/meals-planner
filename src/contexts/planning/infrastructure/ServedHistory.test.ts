import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Database } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { openDatabase } from '../../../platform/sqlite/openDatabase.ts';
import { MealId } from '../../shared-kernel/MealId.ts';
import { SlotRef } from '../../shared-kernel/SlotRef.ts';
import { WeekId } from '../../shared-kernel/WeekId.ts';
import type { ServedHistory } from '../domain/ServedHistory.ts';
import { WeekMenu } from '../domain/WeekMenu.ts';
import type { WeekMenuRepository } from '../domain/WeekMenuRepository.ts';
import { InMemoryServedHistory } from './InMemoryServedHistory.ts';
import { InMemoryWeekMenuRepository } from './InMemoryWeekMenuRepository.ts';
import { migratePlanning } from './migratePlanning.ts';
import { SqliteServedHistory } from './SqliteServedHistory.ts';
import { SqliteWeekMenuRepository } from './SqliteWeekMenuRepository.ts';

const weeks = ['2026-11-30', '2026-12-07', '2026-12-14', '2026-12-21'].map((week) => WeekId.from(week));
const [first, second, third, fourth] = weeks as [WeekId, WeekId, WeekId, WeekId];
const monday = (week: WeekId) => SlotRef.from(week.value, 'lunch');
const lentejas = MealId.generate();
const tortilla = MealId.generate();

let directory: string;
let database: Database;

const openSqlite = (): [WeekMenuRepository, ServedHistory] => {
  database = openDatabase(join(directory, 'meals.db'));
  migratePlanning(database);
  return [new SqliteWeekMenuRepository(database), new SqliteServedHistory(database)];
};

const openInMemory = (): [WeekMenuRepository, ServedHistory] => {
  const menus = new InMemoryWeekMenuRepository();
  return [menus, new InMemoryServedHistory(menus)];
};

beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), 'served-'));
});

afterEach(() => {
  if (database?.isOpen) database.close();
  rmSync(directory, { recursive: true });
});

describe.each<[string, () => [WeekMenuRepository, ServedHistory]]>([
  ['InMemoryServedHistory', openInMemory],
  ['SqliteServedHistory', openSqlite],
])('%s', (_, create) => {
  let menus: WeekMenuRepository;
  let history: ServedHistory;

  beforeEach(() => {
    [menus, history] = create();
  });

  const save = (week: WeekId, mealId: MealId, confirmed: boolean) => {
    const draft = WeekMenu.generate(week, new Map([[monday(week).key, mealId]]));
    return menus.save(confirmed ? draft.confirm() : draft);
  };

  it('knows nothing without menus', async () => {
    expect(await history.lastServedBefore(fourth)).toEqual(new Map());
  });

  it('ignores a meal in a draft', async () => {
    await save(second, lentejas, false);

    expect(await history.lastServedBefore(fourth)).toEqual(new Map());
  });

  it('counts a meal in a confirmed menu', async () => {
    await save(second, lentejas, true);

    expect(await history.lastServedBefore(fourth)).toEqual(new Map([[lentejas.value, second]]));
  });

  it('keeps the latest week of a meal served several times', async () => {
    await save(first, lentejas, true);
    await save(third, lentejas, true);

    expect(await history.lastServedBefore(fourth)).toEqual(new Map([[lentejas.value, third]]));
  });

  it('leaves out the week asked for and the later ones', async () => {
    await save(second, lentejas, true);
    await save(third, tortilla, true);
    await save(fourth, MealId.generate(), true);

    expect(await history.lastServedBefore(third)).toEqual(new Map([[lentejas.value, second]]));
  });

  it('stops counting a meal taken out of a confirmed menu', async () => {
    const confirmed = WeekMenu.generate(second, new Map([[monday(second).key, lentejas]])).confirm();
    await menus.save(confirmed);
    await menus.save(confirmed.empty(monday(second)));

    expect(await history.lastServedBefore(fourth)).toEqual(new Map());
  });

  it('does not count empty or unfilled slots', async () => {
    await menus.save(WeekMenu.generate(second, new Map()).empty(monday(second)).confirm());

    expect(await history.lastServedBefore(fourth)).toEqual(new Map());
  });

  describe('isServed', () => {
    it('is served when a confirmed menu of any week holds the meal', async () => {
      await save(first, lentejas, true);
      await save(fourth, tortilla, true);

      expect(await history.isServed(lentejas)).toBe(true);
      expect(await history.isServed(tortilla)).toBe(true);
    });

    it('is not served when only a draft holds the meal', async () => {
      await save(second, lentejas, false);

      expect(await history.isServed(lentejas)).toBe(false);
    });

    it('is not served by a meal no menu holds', async () => {
      await save(second, tortilla, true);

      expect(await history.isServed(lentejas)).toBe(false);
    });

    it('is not served once the meal is taken out of the confirmed menu', async () => {
      const confirmed = WeekMenu.generate(second, new Map([[monday(second).key, lentejas]])).confirm();
      await menus.save(confirmed);
      await menus.save(confirmed.empty(monday(second)));

      expect(await history.isServed(lentejas)).toBe(false);
    });
  });
});
