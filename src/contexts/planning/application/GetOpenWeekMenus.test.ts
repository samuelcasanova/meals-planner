import { describe, expect, it } from 'vitest';
import { MealId } from '../../shared-kernel/MealId.ts';
import { WeekId } from '../../shared-kernel/WeekId.ts';
import type { CatalogEntry } from '../domain/MealCatalog.ts';
import { PlannableMeal, type PlannableMealDetails } from '../domain/PlannableMeal.ts';
import type { ServedHistory } from '../domain/ServedHistory.ts';
import { WeekMenu } from '../domain/WeekMenu.ts';
import { InMemoryMealCatalog } from '../infrastructure/InMemoryMealCatalog.ts';
import { InMemoryWeekMenuRepository } from '../infrastructure/InMemoryWeekMenuRepository.ts';
import { InMemoryServedHistory } from '../infrastructure/InMemoryServedHistory.ts';
import { GetOpenWeekMenus } from './GetOpenWeekMenus.ts';

const sunday = { today: () => '2026-12-20' };
const nextWeek = WeekId.from('2026-12-21');

describe('GetOpenWeekMenus', () => {
  it('gives the current and next week, with no menu where none was generated', async () => {
    const menus = new InMemoryWeekMenuRepository();

    const result = await new GetOpenWeekMenus(
      menus,
      new InMemoryMealCatalog([]),
      sunday,
      new InMemoryServedHistory(menus),
    ).run();

    expect(result).toEqual({
      current: { week: '2026-12-14', menu: null },
      next: { week: '2026-12-21', menu: null },
    });
  });

  const mealDetails = (overrides: Partial<PlannableMealDetails> = {}): PlannableMealDetails => ({
    id: MealId.generate(),
    active: true,
    mealtimes: ['lunch', 'dinner'],
    weekdays: ['monday'],
    season: [],
    repeatGap: 2,
    fixed: false,
    ...overrides,
  });

  const entryOf = (details: PlannableMealDetails, name = 'Lentejas', category = 'green'): CatalogEntry => ({
    name,
    category,
    meal: PlannableMeal.from(details),
  });

  const mondayLunchSlot = async (entry: CatalogEntry, history?: ServedHistory) => {
    const menus = new InMemoryWeekMenuRepository();
    await menus.save(WeekMenu.generate(nextWeek, new Map([['2026-12-21 lunch', entry.meal.id]])));

    const { next } = await new GetOpenWeekMenus(
      menus,
      new InMemoryMealCatalog([entry]),
      sunday,
      history ?? new InMemoryServedHistory(menus),
    ).run();

    return next.menu!.slots[0];
  };

  it('Renamed meal', async () => {
    const entry = entryOf(mealDetails(), 'Lentejas con chorizo', 'red');

    expect(await mondayLunchSlot(entry)).toEqual({
      date: '2026-12-21',
      mealtime: 'lunch',
      state: 'meal',
      pinned: false,
      warnings: [],
      meal: { id: entry.meal.id.value, name: 'Lentejas con chorizo', category: 'red' },
    });
  });

  it('Deactivated meal stays', async () => {
    expect(await mondayLunchSlot(entryOf(mealDetails({ active: false })))).toMatchObject({
      state: 'meal',
      meal: { name: 'Lentejas' },
    });
  });

  it('Deactivated meal causes no warning', async () => {
    const lentejas = mealDetails();
    const menus = new InMemoryWeekMenuRepository();
    await menus.save(WeekMenu.generate(nextWeek, new Map([['2026-12-21 lunch', lentejas.id]])));
    const show = async (details: PlannableMealDetails) =>
      (
        await new GetOpenWeekMenus(
          menus,
          new InMemoryMealCatalog([entryOf(details)]),
          sunday,
          new InMemoryServedHistory(menus),
        ).run()
      ).next.menu!.slots[0];

    expect(await show(lentejas)).toMatchObject({ warnings: [] });
    expect(await show({ ...lentejas, active: false, weekdays: ['tuesday'] })).toMatchObject({ warnings: [] });
  });

  it('Warning goes away when the placement changes', async () => {
    const paella = mealDetails({ mealtimes: ['dinner'] });
    const menus = new InMemoryWeekMenuRepository();
    await menus.save(WeekMenu.generate(nextWeek, new Map([['2026-12-21 lunch', paella.id]])));
    const show = async (details: PlannableMealDetails) =>
      (
        await new GetOpenWeekMenus(
          menus,
          new InMemoryMealCatalog([entryOf(details)]),
          sunday,
          new InMemoryServedHistory(menus),
        ).run()
      ).next.menu!.slots[0];

    expect(await show(paella)).toMatchObject({ warnings: ['mealtime'] });
    expect(await show({ ...paella, mealtimes: ['lunch', 'dinner'] })).toMatchObject({ warnings: [] });
  });

  it('warns about the repeat gap using the served history before that week', async () => {
    const lentejas = mealDetails({ repeatGap: 2 });
    const servedLastWeek: ServedHistory = {
      isServed: async () => false,
      lastServedBefore: async (week) =>
        week.equals(nextWeek) ? new Map([[lentejas.id.value, WeekId.from('2026-12-14')]]) : new Map(),
    };

    expect(await mondayLunchSlot(entryOf(lentejas), servedLastWeek)).toMatchObject({ warnings: ['repeat-gap'] });
  });

  it('shows no warning on slots without a meal', async () => {
    const menus = new InMemoryWeekMenuRepository();
    await menus.save(WeekMenu.generate(nextWeek, new Map()));

    const { next } = await new GetOpenWeekMenus(
      menus,
      new InMemoryMealCatalog([]),
      sunday,
      new InMemoryServedHistory(menus),
    ).run();

    expect(next.menu!.slots.every(({ warnings }) => warnings.length === 0)).toBe(true);
  });
});
