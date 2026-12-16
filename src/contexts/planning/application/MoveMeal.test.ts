import { beforeEach, describe, expect, it } from 'vitest';
import { MealId } from '../../shared-kernel/MealId.ts';
import { mealtimeValues } from '../../shared-kernel/Mealtime.ts';
import { SlotRef } from '../../shared-kernel/SlotRef.ts';
import { weekdayValues } from '../../shared-kernel/Weekday.ts';
import { WeekId } from '../../shared-kernel/WeekId.ts';
import type { CatalogEntry } from '../domain/MealCatalog.ts';
import { PlannableMeal, type PlannableMealDetails } from '../domain/PlannableMeal.ts';
import { SlotHasNoMealError } from '../domain/SlotHasNoMealError.ts';
import { SlotNotInWeekError } from '../domain/SlotNotInWeekError.ts';
import { WeekMenu } from '../domain/WeekMenu.ts';
import { WeekMenuNotFoundError } from '../domain/WeekMenuNotFoundError.ts';
import { WeekNotOpenError } from '../domain/WeekNotOpenError.ts';
import { InMemoryMealCatalog } from '../infrastructure/InMemoryMealCatalog.ts';
import { InMemoryWeekMenuRepository } from '../infrastructure/InMemoryWeekMenuRepository.ts';
import { RecordingWeekMenuEventPublisher } from '../infrastructure/RecordingWeekMenuEventPublisher.ts';
import { InMemoryServedHistory } from '../infrastructure/InMemoryServedHistory.ts';
import { ChangeOpenWeekMenu } from './ChangeOpenWeekMenu.ts';
import { MoveMeal } from './MoveMeal.ts';
import { slotViewAt } from './WeekMenuView.ts';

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
    fixed: false,
    ...overrides,
  }),
});

const nextWeek = WeekId.from('2026-12-21');
const clock = { today: () => '2026-12-20' };
const mondayLunch = SlotRef.from('2026-12-21', 'lunch');
const thursdayDinner = SlotRef.from('2026-12-24', 'dinner');
const fromMondayLunch = { week: '2026-12-21', date: '2026-12-21', mealtime: 'lunch' } as const;
const toThursdayDinner = { date: '2026-12-24', mealtime: 'dinner' } as const;

describe('MoveMeal', () => {
  let menus: InMemoryWeekMenuRepository;

  beforeEach(() => {
    menus = new InMemoryWeekMenuRepository();
  });

  const move = (entries: CatalogEntry[]) =>
    new MoveMeal(
      new ChangeOpenWeekMenu(
        menus,
        new InMemoryMealCatalog(entries),
        clock,
        new InMemoryServedHistory(menus),
        new RecordingWeekMenuEventPublisher(),
      ),
    );

  it('swaps two meals and saves the menu', async () => {
    const lentejas = entry('Lentejas');
    const tortilla = entry('Tortilla');
    await menus.save(
      WeekMenu.generate(
        nextWeek,
        new Map([
          [mondayLunch.key, lentejas.meal.id],
          [thursdayDinner.key, tortilla.meal.id],
        ]),
      ).pin(mondayLunch),
    );

    const view = await move([lentejas, tortilla]).run({ ...fromMondayLunch, to: toThursdayDinner });

    expect(slotViewAt(view.slots, thursdayDinner)).toMatchObject({ meal: { name: 'Lentejas' }, pinned: true });
    expect(slotViewAt(view.slots, mondayLunch)).toMatchObject({ meal: { name: 'Tortilla' }, pinned: false });
    expect((await menus.findByWeek(nextWeek))?.mealAt(thursdayDinner)).toBe(lentejas.meal.id);
  });

  it('shows the rule warnings the move causes, for both meals', async () => {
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

    const view = await move([paella, sopa]).run({ ...fromMondayLunch, to: toThursdayDinner });

    expect(slotViewAt(view.slots, thursdayDinner)).toMatchObject({ meal: { name: 'Paella' }, warnings: ['mealtime'] });
    expect(slotViewAt(view.slots, mondayLunch)).toMatchObject({ meal: { name: 'Sopa' }, warnings: ['mealtime'] });
  });

  it('rejects a slot without a meal and saves nothing', async () => {
    const menu = WeekMenu.generate(nextWeek, new Map());
    await menus.save(menu);

    await expect(move([]).run({ ...fromMondayLunch, to: toThursdayDinner })).rejects.toThrow(SlotHasNoMealError);
    expect(await menus.findByWeek(nextWeek)).toEqual(menu);
  });

  it('rejects a destination outside the week', async () => {
    const lentejas = entry('Lentejas');
    await menus.save(WeekMenu.generate(nextWeek, new Map([[mondayLunch.key, lentejas.meal.id]])));

    await expect(
      move([lentejas]).run({ ...fromMondayLunch, to: { date: '2026-12-28', mealtime: 'lunch' } }),
    ).rejects.toThrow(SlotNotInWeekError);
  });

  it('rejects a week that is not open and a week without a menu', async () => {
    await expect(
      move([]).run({ week: '2026-12-07', date: '2026-12-07', mealtime: 'lunch', to: toThursdayDinner }),
    ).rejects.toThrow(WeekNotOpenError);
    await expect(move([]).run({ ...fromMondayLunch, to: toThursdayDinner })).rejects.toThrow(WeekMenuNotFoundError);
  });
});
