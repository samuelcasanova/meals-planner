import { beforeEach, describe, expect, it } from 'vitest';
import { MealId } from '../../shared-kernel/MealId.ts';
import { mealtimeValues } from '../../shared-kernel/Mealtime.ts';
import { weekdayValues } from '../../shared-kernel/Weekday.ts';
import { WeekId } from '../../shared-kernel/WeekId.ts';
import type { CatalogEntry } from '../domain/MealCatalog.ts';
import { PlannableMeal, type PlannableMealDetails } from '../domain/PlannableMeal.ts';
import { MenuAlreadyConfirmedError } from '../domain/MenuAlreadyConfirmedError.ts';
import { WeekNotNextError } from '../domain/WeekNotNextError.ts';
import { SlotRef } from '../../shared-kernel/SlotRef.ts';
import { WeekMenu } from '../domain/WeekMenu.ts';
import { InMemoryServedHistory } from '../infrastructure/InMemoryServedHistory.ts';
import { InMemoryMealCatalog } from '../infrastructure/InMemoryMealCatalog.ts';
import { InMemoryWeekMenuRepository } from '../infrastructure/InMemoryWeekMenuRepository.ts';
import { GenerateWeekMenu } from './GenerateWeekMenu.ts';
import { slotViewAt, type WeekMenuView } from './WeekMenuView.ts';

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

const sunday = { today: () => '2026-12-20' };

describe('GenerateWeekMenu', () => {
  let menus: InMemoryWeekMenuRepository;

  beforeEach(() => {
    menus = new InMemoryWeekMenuRepository();
  });

  const generator = (entries: CatalogEntry[]) =>
    new GenerateWeekMenu(
      menus,
      new InMemoryMealCatalog(entries),
      sunday,
      new InMemoryServedHistory(menus),
      Math.random,
    );

  it('Generated menu has every slot', async () => {
    const entries = Array.from({ length: 30 }, (_, index) => entry(`Plato ${index}`));

    const view = await generator(entries).run({ week: '2026-12-21' });

    expect(view.week).toBe('2026-12-21');
    expect(view.status).toBe('draft');
    expect(view.slots).toHaveLength(14);
    expect(new Set(view.slots.map((slot) => slot.meal?.id)).size).toBe(14);
    expect(view.slots[0]).toMatchObject({ date: '2026-12-21', mealtime: 'lunch', state: 'meal', pinned: false });
  });

  it('Current week cannot be generated', async () => {
    await expect(generator([]).run({ week: '2026-12-14' })).rejects.toThrow(WeekNotNextError);
    expect(await menus.findByWeek(WeekId.from('2026-12-14'))).toBeUndefined();
  });

  it('Confirmed menu cannot be generated again', async () => {
    const entries = Array.from({ length: 30 }, (_, index) => entry(`Plato ${index}`));
    const confirmed = WeekMenu.generate(
      WeekId.from('2026-12-21'),
      new Map([['2026-12-21 lunch', entries[0]!.meal.id]]),
    ).confirm();
    await menus.save(confirmed);

    await expect(generator(entries).run({ week: '2026-12-21' })).rejects.toThrow(MenuAlreadyConfirmedError);
    expect(await menus.findByWeek(WeekId.from('2026-12-21'))).toEqual(confirmed);
  });

  it('saves the menu with its unfilled slots', async () => {
    const view = await generator([entry('Paella', { mealtimes: ['lunch'], weekdays: ['sunday'] })]).run({
      week: '2026-12-21',
    });

    const saved = await menus.findByWeek(WeekId.from('2026-12-21'));

    expect(view.slots.filter((slot) => slot.state === 'unfilled')).toHaveLength(13);
    expect(saved?.slots.filter(({ state }) => state.kind === 'unfilled')).toHaveLength(13);
  });

  it('Regenerate around pinned and empty slots', async () => {
    const lentejas = entry('Lentejas');
    const others = Array.from({ length: 30 }, (_, index) => entry(`Plato ${index}`));
    const first = generator([lentejas, ...others]);
    await menus.save(
      WeekMenu.generate(WeekId.from('2026-12-21'), new Map([['2026-12-21 lunch', lentejas.meal.id]]))
        .pin(SlotRef.from('2026-12-21', 'lunch'))
        .empty(SlotRef.from('2026-12-26', 'dinner')),
    );

    for (let run = 0; run < 10; run++) {
      const view = await first.run({ week: '2026-12-21' });

      expect(view.slots[0]).toMatchObject({ pinned: true, meal: { name: 'Lentejas' } });
      expect(view.slots.filter((slot) => slot.meal?.name === 'Lentejas')).toHaveLength(1);
      expect(view.slots.find((slot) => slot.date === '2026-12-26' && slot.mealtime === 'dinner')?.state).toBe('empty');
    }
  });

  it('Unfilled slot tried again', async () => {
    await generator([entry('Paella', { mealtimes: ['lunch'] })]).run({ week: '2026-12-21' });
    const merluza = entry('Merluza', { mealtimes: ['dinner'], weekdays: ['friday'] });

    const view = await generator([entry('Paella', { mealtimes: ['lunch'] }), merluza]).run({ week: '2026-12-21' });

    expect(view.slots.find((slot) => slot.date === '2026-12-25' && slot.mealtime === 'dinner')?.meal?.name).toBe(
      'Merluza',
    );
  });

  it('leaves out a meal served within its repeat gap', async () => {
    const lentejas = entry('Lentejas', { repeatGap: 2 });
    const tortilla = entry('Tortilla', { repeatGap: 1 });
    const history = {
      isServed: async () => false,
      lastServedBefore: async () =>
        new Map([
          [lentejas.meal.id.value, WeekId.from('2026-12-14')],
          [tortilla.meal.id.value, WeekId.from('2026-12-14')],
        ]),
    };
    const generate = new GenerateWeekMenu(
      menus,
      new InMemoryMealCatalog([lentejas, tortilla]),
      sunday,
      history,
      Math.random,
    );

    const view = await generate.run({ week: '2026-12-21' });

    expect(view.slots.filter((slot) => slot.meal?.name === 'Lentejas')).toHaveLength(0);
    expect(view.slots.filter((slot) => slot.meal?.name === 'Tortilla')).toHaveLength(1);
  });

  describe('with a meal fixed to Sunday dinner', () => {
    const week = WeekId.from('2026-12-21');
    const sundayDinner = SlotRef.from('2026-12-27', 'dinner');
    const wednesdayDinner = SlotRef.from('2026-12-23', 'dinner');
    const pizza = entry('Pizza', { fixed: true, mealtimes: ['dinner'], weekdays: ['sunday'] });
    const others = Array.from({ length: 30 }, (_, index) => entry(`Plato ${index}`));
    const mealIn = (view: WeekMenuView, slot: SlotRef) => slotViewAt(view.slots, slot)?.meal?.name;
    const regenerate = () => generator([pizza, ...others]).run({ week: week.value });

    it('Fixed meal pinned in another slot', async () => {
      await menus.save(WeekMenu.generate(week, new Map([[wednesdayDinner.key, pizza.meal.id]])).pin(wednesdayDinner));

      const view = await regenerate();

      expect(mealIn(view, wednesdayDinner)).toBe('Pizza');
      expect(mealIn(view, sundayDinner)).toMatch(/^Plato /);
    });

    it('Another meal pinned in the slot of a fixed meal', async () => {
      const tortilla = others[0]!;
      await menus.save(WeekMenu.generate(week, new Map([[sundayDinner.key, tortilla.meal.id]])).pin(sundayDinner));

      const view = await regenerate();

      expect(mealIn(view, sundayDinner)).toBe(tortilla.name);
      expect(view.slots.filter((slot) => slot.meal?.name === 'Pizza')).toHaveLength(0);
    });
  });
});
