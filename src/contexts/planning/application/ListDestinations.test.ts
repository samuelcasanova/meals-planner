import { beforeEach, describe, expect, it } from 'vitest';
import { MealId } from '../../shared-kernel/MealId.ts';
import { mealtimeValues } from '../../shared-kernel/Mealtime.ts';
import { SlotRef } from '../../shared-kernel/SlotRef.ts';
import { weekdayValues } from '../../shared-kernel/Weekday.ts';
import { WeekId } from '../../shared-kernel/WeekId.ts';
import type { CatalogEntry } from '../domain/MealCatalog.ts';
import { PlannableMeal, type PlannableMealDetails } from '../domain/PlannableMeal.ts';
import type { ServedHistory } from '../domain/ServedHistory.ts';
import { SlotHasNoMealError } from '../domain/SlotHasNoMealError.ts';
import { WeekMenu } from '../domain/WeekMenu.ts';
import { WeekMenuNotFoundError } from '../domain/WeekMenuNotFoundError.ts';
import { WeekNotOpenError } from '../domain/WeekNotOpenError.ts';
import { InMemoryMealCatalog } from '../infrastructure/InMemoryMealCatalog.ts';
import { InMemoryWeekMenuRepository } from '../infrastructure/InMemoryWeekMenuRepository.ts';
import { NoServedHistory } from '../infrastructure/NoServedHistory.ts';
import { ListDestinations } from './ListDestinations.ts';

const entry = (name: string, overrides: Partial<PlannableMealDetails> = {}): CatalogEntry => ({
  name,
  category: 'green',
  meal: PlannableMeal.from({
    id: MealId.generate(),
    active: true,
    mealtimes: [...mealtimeValues],
    weekdays: [...weekdayValues],
    season: [],
    repeatGap: 1,
    ...overrides,
  }),
});

const nextWeek = WeekId.from('2026-12-21');
const clock = { today: () => '2026-12-20' };
const mondayLunch = SlotRef.from('2026-12-21', 'lunch');
const thursdayDinner = SlotRef.from('2026-12-24', 'dinner');
const saturdayDinner = SlotRef.from('2026-12-26', 'dinner');
const fromMondayLunch = { week: '2026-12-21', date: '2026-12-21', mealtime: 'lunch' } as const;

describe('ListDestinations', () => {
  let menus: InMemoryWeekMenuRepository;

  beforeEach(() => {
    menus = new InMemoryWeekMenuRepository();
  });

  const list = (entries: CatalogEntry[], history: ServedHistory = new NoServedHistory()) =>
    new ListDestinations(menus, new InMemoryMealCatalog(entries), clock, history);
  const at = (destinations: { date: string; mealtime: string }[], ref: SlotRef) =>
    destinations.find((destination) => destination.date === ref.date && destination.mealtime === ref.mealtime);

  it('Both meals checked before a move', async () => {
    const paella = entry('Paella', { mealtimes: ['lunch'] });
    const sopa = entry('Sopa', { mealtimes: ['dinner'] });
    await menus.save(
      WeekMenu.generate(
        nextWeek,
        new Map([
          [mondayLunch.key, paella.meal.id],
          [thursdayDinner.key, sopa.meal.id],
        ]),
      ),
    );

    const destinations = await list([paella, sopa]).run(fromMondayLunch);

    expect(at(destinations, thursdayDinner)).toMatchObject({
      state: 'meal',
      meal: { name: 'Sopa' },
      movedWarnings: ['mealtime'],
      swappedWarnings: ['mealtime'],
    });
  });

  it('lists the other 13 slots in calendar order, with what they hold', async () => {
    const lentejas = entry('Lentejas');
    await menus.save(WeekMenu.generate(nextWeek, new Map([[mondayLunch.key, lentejas.meal.id]])).empty(saturdayDinner));

    const destinations = await list([lentejas]).run(fromMondayLunch);

    expect(destinations).toHaveLength(13);
    expect(at(destinations, mondayLunch)).toBeUndefined();
    expect(destinations[0]).toMatchObject({ date: '2026-12-21', mealtime: 'dinner', state: 'unfilled', meal: null });
    expect(at(destinations, saturdayDinner)).toMatchObject({ state: 'empty', meal: null, swappedWarnings: [] });
  });

  it('warns about the repeat gap with the served history', async () => {
    const lentejas = entry('Lentejas', { repeatGap: 2 });
    const servedThisWeek: ServedHistory = {
      lastServedBefore: async () => new Map([[lentejas.meal.id.value, WeekId.from('2026-12-14')]]),
    };
    await menus.save(WeekMenu.generate(nextWeek, new Map([[mondayLunch.key, lentejas.meal.id]])));

    const destinations = await list([lentejas], servedThisWeek).run(fromMondayLunch);

    expect(at(destinations, thursdayDinner)).toMatchObject({ movedWarnings: ['repeat-gap'] });
  });

  it('saves nothing', async () => {
    const lentejas = entry('Lentejas');
    const menu = WeekMenu.generate(nextWeek, new Map([[mondayLunch.key, lentejas.meal.id]]));
    await menus.save(menu);

    await list([lentejas]).run(fromMondayLunch);

    expect(await menus.findByWeek(nextWeek)).toEqual(menu);
  });

  it('rejects a slot without a meal, a week that is not open and a week without a menu', async () => {
    await expect(list([]).run({ ...fromMondayLunch, week: '2026-12-07', date: '2026-12-07' })).rejects.toThrow(
      WeekNotOpenError,
    );
    await expect(list([]).run(fromMondayLunch)).rejects.toThrow(WeekMenuNotFoundError);
    await menus.save(WeekMenu.generate(nextWeek, new Map()));
    await expect(list([]).run(fromMondayLunch)).rejects.toThrow(SlotHasNoMealError);
  });
});
