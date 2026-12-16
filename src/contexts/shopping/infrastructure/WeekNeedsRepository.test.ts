import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Database } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { openDatabase } from '../../../platform/sqlite/openDatabase.ts';
import { WeekId } from '../../shared-kernel/WeekId.ts';
import { WeekNeeds, type StoredMeal } from '../domain/WeekNeeds.ts';
import type { WeekNeedsRepository } from '../domain/WeekNeedsRepository.ts';
import { InMemoryWeekNeedsRepository } from './InMemoryWeekNeedsRepository.ts';
import { migrateShopping } from './migrateShopping.ts';
import { SqliteWeekNeedsRepository } from './SqliteWeekNeedsRepository.ts';

const week = WeekId.from('2026-12-14');
const nextWeek = week.next();

const pending = (mealId: string, ...ingredientIds: string[]): StoredMeal => ({ mealId, ingredientIds, cleared: false });
const cleared = (mealId: string, ...ingredientIds: string[]): StoredMeal => ({ mealId, ingredientIds, cleared: true });
const needsOf = (of: WeekId, ...meals: StoredMeal[]) => WeekNeeds.from({ week: of.value, meals });

let directory: string;
let database: Database;

const openSqliteRepository = (): WeekNeedsRepository => {
  database = openDatabase(join(directory, 'meals.db'));
  migrateShopping(database);
  return new SqliteWeekNeedsRepository(database);
};

beforeEach(() => {
  directory = mkdtempSync(join(tmpdir(), 'shopping-'));
});

afterEach(() => {
  if (database?.isOpen) database.close();
  rmSync(directory, { recursive: true });
});

describe.each<[string, () => WeekNeedsRepository]>([
  ['InMemoryWeekNeedsRepository', () => new InMemoryWeekNeedsRepository()],
  ['SqliteWeekNeedsRepository', openSqliteRepository],
])('%s', (_, create) => {
  let repository: WeekNeedsRepository;

  beforeEach(() => {
    repository = create();
  });

  it('finds a week without recorded meals empty', async () => {
    expect(await repository.findByWeek(week)).toEqual(needsOf(week));
  });

  it('finds needs saved for the first time, with their ingredients in order', async () => {
    const needs = needsOf(
      week,
      pending('tortilla', 'huevos', 'cebolla'),
      cleared('lentejas', 'chorizo'),
      pending('pan'),
    );

    await repository.save(needs);

    expect(await repository.findByWeek(week)).toEqual(needs);
  });

  it('replaces the needs of a week saved again', async () => {
    await repository.save(needsOf(week, pending('lentejas', 'chorizo'), pending('tortilla', 'huevos')));
    const again = needsOf(week, cleared('tortilla', 'huevos'), pending('arroz', 'tomate'));

    await repository.save(again);

    expect(await repository.findByWeek(week)).toEqual(again);
  });

  it('finds a week empty once its last meal is dropped', async () => {
    await repository.save(needsOf(week, pending('lentejas', 'chorizo')));

    await repository.save(needsOf(week));

    expect(await repository.findByWeek(week)).toEqual(needsOf(week));
  });

  it('keeps the same meal of two weeks apart', async () => {
    await repository.save(needsOf(week, cleared('lentejas', 'chorizo')));
    await repository.save(needsOf(nextWeek, pending('lentejas', 'morcilla')));

    expect(await repository.findByWeek(week)).toEqual(needsOf(week, cleared('lentejas', 'chorizo')));
    expect(await repository.findByWeek(nextWeek)).toEqual(needsOf(nextWeek, pending('lentejas', 'morcilla')));
  });

  it('finds only the weeks with something pending, with their cleared meals too', async () => {
    const halfCleared = needsOf(nextWeek, cleared('lentejas', 'chorizo'), pending('tortilla', 'huevos'));
    await repository.save(needsOf(week, cleared('lentejas', 'chorizo')));
    await repository.save(halfCleared);
    await repository.save(needsOf(nextWeek.next()));

    expect(await repository.findPending()).toEqual([halfCleared]);
  });

  it('finds every week with something pending', async () => {
    await repository.save(needsOf(week, pending('lentejas', 'chorizo')));
    await repository.save(needsOf(nextWeek, pending('tortilla', 'huevos')));

    expect(await repository.findPending()).toEqual([
      needsOf(week, pending('lentejas', 'chorizo')),
      needsOf(nextWeek, pending('tortilla', 'huevos')),
    ]);
  });
});

describe('SqliteWeekNeedsRepository', () => {
  it('keeps needs across restarts', async () => {
    const needs = needsOf(week, pending('lentejas', 'chorizo'));
    await openSqliteRepository().save(needs);
    database.close();

    expect(await openSqliteRepository().findByWeek(week)).toEqual(needs);
  });
});
