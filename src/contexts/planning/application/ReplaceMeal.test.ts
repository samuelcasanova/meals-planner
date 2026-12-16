import { beforeEach, describe, expect, it } from 'vitest';
import { MealId } from '../../shared-kernel/MealId.ts';
import { mealtimeValues } from '../../shared-kernel/Mealtime.ts';
import { SlotRef } from '../../shared-kernel/SlotRef.ts';
import { weekdayValues } from '../../shared-kernel/Weekday.ts';
import { WeekId } from '../../shared-kernel/WeekId.ts';
import { MealInactiveError } from '../domain/MealInactiveError.ts';
import type { CatalogEntry } from '../domain/MealCatalog.ts';
import { MealNotFoundError } from '../domain/MealNotFoundError.ts';
import { MealTwiceInWeekError } from '../domain/MealTwiceInWeekError.ts';
import { PlannableMeal, type PlannableMealDetails } from '../domain/PlannableMeal.ts';
import type { ServedHistory } from '../domain/ServedHistory.ts';
import { WeekMenu } from '../domain/WeekMenu.ts';
import { WeekNotOpenError } from '../domain/WeekNotOpenError.ts';
import { InMemoryMealCatalog } from '../infrastructure/InMemoryMealCatalog.ts';
import { InMemoryWeekMenuRepository } from '../infrastructure/InMemoryWeekMenuRepository.ts';
import { RecordingWeekMenuEventPublisher } from '../infrastructure/RecordingWeekMenuEventPublisher.ts';
import { InMemoryServedHistory } from '../infrastructure/InMemoryServedHistory.ts';
import { ChangeOpenWeekMenu } from './ChangeOpenWeekMenu.ts';
import { EmptySlot } from './EmptySlot.ts';
import { ReplaceMeal } from './ReplaceMeal.ts';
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

const currentWeek = WeekId.from('2026-12-14');
const nextWeek = WeekId.from('2026-12-21');
const clock = { today: () => '2026-12-20' };
const mondayLunch = SlotRef.from('2026-12-21', 'lunch');
const mondayDinner = { week: '2026-12-21', date: '2026-12-21', mealtime: 'dinner' } as const;

describe('ReplaceMeal', () => {
  let menus: InMemoryWeekMenuRepository;

  beforeEach(() => {
    menus = new InMemoryWeekMenuRepository();
  });

  const replace = (entries: CatalogEntry[], history: ServedHistory = new InMemoryServedHistory(menus)) =>
    new ReplaceMeal(
      new ChangeOpenWeekMenu(
        menus,
        new InMemoryMealCatalog(entries),
        clock,
        history,
        new RecordingWeekMenuEventPublisher(),
      ),
    );

  it('Replacement that breaks a rule is accepted', async () => {
    const paella = entry('Paella', { mealtimes: ['lunch'] });
    await menus.save(WeekMenu.generate(nextWeek, new Map()));

    const view = await replace([paella]).run({ ...mondayDinner, mealId: paella.meal.id.value });

    expect(slotViewAt(view.slots, mondayDinner)).toMatchObject({
      state: 'meal',
      meal: { name: 'Paella' },
      warnings: ['mealtime'],
    });
  });

  it('Meal already in the week cannot be a replacement', async () => {
    const pizza = entry('Pizza casera');
    const lentejas = entry('Lentejas');
    const menu = WeekMenu.generate(
      nextWeek,
      new Map([
        [mondayLunch.key, lentejas.meal.id],
        [SlotRef.from('2026-12-24', 'dinner').key, pizza.meal.id],
      ]),
    );
    await menus.save(menu);

    await expect(
      replace([pizza, lentejas]).run({
        week: '2026-12-21',
        date: '2026-12-21',
        mealtime: 'lunch',
        mealId: pizza.meal.id.value,
      }),
    ).rejects.toThrow(MealTwiceInWeekError);
    expect(await menus.findByWeek(nextWeek)).toEqual(menu);
  });

  it('Meal replaced after confirming', async () => {
    const lentejas = entry('Lentejas');
    const tortilla = entry('Tortilla');
    await menus.save(WeekMenu.generate(nextWeek, new Map([[mondayLunch.key, lentejas.meal.id]])).confirm());

    const view = await replace([lentejas, tortilla]).run({
      week: '2026-12-21',
      date: '2026-12-21',
      mealtime: 'lunch',
      mealId: tortilla.meal.id.value,
    });

    expect(slotViewAt(view.slots, mondayLunch)).toMatchObject({ meal: { name: 'Tortilla' } });
    expect(view.status).toBe('confirmed');
    expect((await menus.findByWeek(nextWeek))?.status).toBe('confirmed');
  });

  describe('served meals', () => {
    const lentejas = entry('Lentejas', { repeatGap: 2 });
    const paella = entry('Paella', { repeatGap: 2 });
    const change = () =>
      new ChangeOpenWeekMenu(
        menus,
        new InMemoryMealCatalog([lentejas, paella]),
        clock,
        new InMemoryServedHistory(menus),
        new RecordingWeekMenuEventPublisher(),
      );
    const slotWith = (item: CatalogEntry, ref: SlotRef) => new Map([[ref.key, item.meal.id]]);
    const nextSlot = (ref: SlotRef) => ({ week: '2026-12-21', date: ref.date, mealtime: ref.mealtime });

    it('Meal in a draft is not served', async () => {
      await menus.save(WeekMenu.generate(currentWeek, slotWith(lentejas, SlotRef.from('2026-12-14', 'lunch'))));
      await menus.save(WeekMenu.generate(nextWeek, new Map()));

      const view = await new ReplaceMeal(change()).run({ ...nextSlot(mondayLunch), mealId: lentejas.meal.id.value });

      expect(slotViewAt(view.slots, mondayLunch)).toMatchObject({ meal: { name: 'Lentejas' }, warnings: [] });
    });

    it('Meal taken out of a confirmed menu is not served', async () => {
      const sundayLunch = SlotRef.from('2026-12-20', 'lunch');
      const nextSunday = SlotRef.from('2026-12-27', 'lunch');
      await menus.save(WeekMenu.generate(currentWeek, slotWith(paella, sundayLunch)).confirm());
      await menus.save(WeekMenu.generate(nextWeek, new Map()));

      await new EmptySlot(change()).run({ week: '2026-12-14', date: sundayLunch.date, mealtime: sundayLunch.mealtime });
      const view = await new ReplaceMeal(change()).run({ ...nextSlot(nextSunday), mealId: paella.meal.id.value });

      expect(slotViewAt(view.slots, nextSunday)).toMatchObject({ meal: { name: 'Paella' }, warnings: [] });
    });

    it('Meal put back in a confirmed menu is served again', async () => {
      await menus.save(WeekMenu.generate(nextWeek, slotWith(lentejas, mondayLunch)).confirm());
      await new EmptySlot(change()).run(nextSlot(mondayLunch));

      const view = await new ReplaceMeal(change()).run({ ...nextSlot(mondayLunch), mealId: lentejas.meal.id.value });

      expect(slotViewAt(view.slots, mondayLunch)).toMatchObject({ meal: { name: 'Lentejas' }, warnings: [] });
      const served = await new InMemoryServedHistory(menus).lastServedBefore(WeekId.from('2026-12-28'));
      expect(served.get(lentejas.meal.id.value)).toEqual(nextWeek);
    });
  });

  it('Inactive meal cannot be a replacement', async () => {
    const fabada = entry('Fabada', { active: false });
    await menus.save(WeekMenu.generate(nextWeek, new Map()));

    await expect(replace([fabada]).run({ ...mondayDinner, mealId: fabada.meal.id.value })).rejects.toThrow(
      MealInactiveError,
    );
  });

  it('rejects a meal the catalog does not have', async () => {
    await menus.save(WeekMenu.generate(nextWeek, new Map()));

    await expect(replace([]).run({ ...mondayDinner, mealId: MealId.generate().value })).rejects.toThrow(
      MealNotFoundError,
    );
  });

  it('One warning per broken rule', async () => {
    const cocido = entry('Cocido', { mealtimes: ['lunch'], season: [1] });
    await menus.save(WeekMenu.generate(currentWeek, new Map()));
    const mondayDinnerOfCurrentWeek = { week: '2026-12-14', date: '2026-12-14', mealtime: 'dinner' } as const;

    const view = await replace([cocido]).run({ ...mondayDinnerOfCurrentWeek, mealId: cocido.meal.id.value });

    expect(slotViewAt(view.slots, mondayDinnerOfCurrentWeek)).toMatchObject({ warnings: ['mealtime', 'season'] });
  });

  it('Warning for a meal served too recently', async () => {
    const lentejas = entry('Lentejas', { repeatGap: 2 });
    const servedThisWeek: ServedHistory = {
      isServed: async () => false,
      lastServedBefore: async () => new Map([[lentejas.meal.id.value, currentWeek]]),
    };
    await menus.save(WeekMenu.generate(nextWeek, new Map()));

    const view = await replace([lentejas], servedThisWeek).run({
      week: '2026-12-21',
      date: '2026-12-21',
      mealtime: 'lunch',
      mealId: lentejas.meal.id.value,
    });

    expect(slotViewAt(view.slots, mondayLunch)).toMatchObject({ warnings: ['repeat-gap'] });
  });

  it('rejects a week that is not open', async () => {
    const tortilla = entry('Tortilla');
    await menus.save(WeekMenu.generate(WeekId.from('2026-12-07'), new Map()));

    await expect(
      replace([tortilla]).run({
        week: '2026-12-07',
        date: '2026-12-07',
        mealtime: 'lunch',
        mealId: tortilla.meal.id.value,
      }),
    ).rejects.toThrow(WeekNotOpenError);
  });
});
