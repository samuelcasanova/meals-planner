import { beforeEach, describe, expect, it } from 'vitest';
import { MealId } from '../../shared-kernel/MealId.ts';
import { mealtimeValues } from '../../shared-kernel/Mealtime.ts';
import { SlotRef } from '../../shared-kernel/SlotRef.ts';
import { weekdayValues } from '../../shared-kernel/Weekday.ts';
import { WeekId } from '../../shared-kernel/WeekId.ts';
import type { CatalogEntry } from '../domain/MealCatalog.ts';
import { NoMealFitsError } from '../domain/NoMealFitsError.ts';
import { PlannableMeal, type PlannableMealDetails } from '../domain/PlannableMeal.ts';
import { SlotHasMealError } from '../domain/SlotHasMealError.ts';
import { WeekMenu } from '../domain/WeekMenu.ts';
import { WeekNotOpenError } from '../domain/WeekNotOpenError.ts';
import { NoServedHistory } from '../infrastructure/NoServedHistory.ts';
import { InMemoryMealCatalog } from '../infrastructure/InMemoryMealCatalog.ts';
import { InMemoryWeekMenuRepository } from '../infrastructure/InMemoryWeekMenuRepository.ts';
import { EmptySlot } from './EmptySlot.ts';
import { FillSlot } from './FillSlot.ts';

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
const thursday = { week: '2026-12-21', date: '2026-12-24', mealtime: 'dinner' } as const;
const fridayInput = { week: '2026-12-21', date: '2026-12-25', mealtime: 'dinner' } as const;
const clock = { today: () => '2026-12-20' };

describe('EmptySlot and FillSlot', () => {
  let menus: InMemoryWeekMenuRepository;

  beforeEach(async () => {
    menus = new InMemoryWeekMenuRepository();
  });

  const slotAt = (view: { slots: { date: string; mealtime: string }[] }, input: { date: string; mealtime: string }) =>
    view.slots.find((slot) => slot.date === input.date && slot.mealtime === input.mealtime);

  it('Eating out', async () => {
    const lentejas = entry('Lentejas');
    const slot = SlotRef.from(thursday.date, thursday.mealtime);
    await menus.save(WeekMenu.generate(nextWeek, new Map([[slot.key, lentejas.meal.id]])).pin(slot));

    const view = await new EmptySlot(menus, new InMemoryMealCatalog([lentejas]), clock, new NoServedHistory()).run(
      thursday,
    );

    expect(slotAt(view, thursday)).toMatchObject({ state: 'empty', pinned: false, meal: null });
    expect(view.slots.some(({ meal }) => meal?.name === 'Lentejas')).toBe(false);
  });

  it('Back home for dinner', async () => {
    const lentejas = entry('Lentejas');
    const pasta = entry('Pasta', { mealtimes: ['dinner'], weekdays: ['thursday'] });
    const lentejasKey = SlotRef.from('2026-12-21', 'lunch').key;
    const menu = WeekMenu.generate(nextWeek, new Map([[lentejasKey, lentejas.meal.id]])).empty(
      SlotRef.from(thursday.date, thursday.mealtime),
    );
    await menus.save(menu);

    const view = await new FillSlot(
      menus,
      new InMemoryMealCatalog([lentejas, pasta]),
      clock,
      new NoServedHistory(),
      Math.random,
    ).run(thursday);

    expect(slotAt(view, thursday)).toMatchObject({ state: 'meal', meal: { name: 'Pasta' } });
    expect(view.slots.filter((slot) => slot.meal?.name === 'Lentejas')).toHaveLength(1);
  });

  it('fills an unfilled slot', async () => {
    await menus.save(WeekMenu.generate(nextWeek, new Map()));
    const merluza = entry('Merluza', { mealtimes: ['dinner'], weekdays: ['friday'] });

    const view = await new FillSlot(
      menus,
      new InMemoryMealCatalog([merluza]),
      clock,
      new NoServedHistory(),
      Math.random,
    ).run(fridayInput);

    expect(slotAt(view, fridayInput)).toMatchObject({ meal: { name: 'Merluza' } });
  });

  it('Nothing fits', async () => {
    const merluza = entry('Merluza', { mealtimes: ['dinner'], weekdays: ['friday'] });
    const friday = SlotRef.from(fridayInput.date, fridayInput.mealtime);
    const taken = WeekMenu.generate(
      nextWeek,
      new Map([[SlotRef.from('2026-12-21', 'lunch').key, merluza.meal.id]]),
    ).empty(friday);
    await menus.save(taken);

    const fill = new FillSlot(menus, new InMemoryMealCatalog([merluza]), clock, new NoServedHistory(), Math.random);

    await expect(fill.run(fridayInput)).rejects.toThrow(NoMealFitsError);
    expect(await menus.findByWeek(nextWeek)).toEqual(taken);
  });

  it('Slot already holds a meal', async () => {
    const lentejas = entry('Lentejas');
    await menus.save(
      WeekMenu.generate(nextWeek, new Map([[SlotRef.from(fridayInput.date, 'dinner').key, lentejas.meal.id]])),
    );

    await expect(
      new FillSlot(menus, new InMemoryMealCatalog([lentejas]), clock, new NoServedHistory(), Math.random).run(
        fridayInput,
      ),
    ).rejects.toThrow(SlotHasMealError);
  });

  it('works on the current week and rejects a past one', async () => {
    const current = WeekId.from('2026-12-14');
    await menus.save(WeekMenu.generate(current, new Map()));
    const pasta = entry('Pasta');
    const fill = new FillSlot(menus, new InMemoryMealCatalog([pasta]), clock, new NoServedHistory(), Math.random);

    const view = await fill.run({ week: '2026-12-14', date: '2026-12-17', mealtime: 'dinner' });

    expect(slotAt(view, { date: '2026-12-17', mealtime: 'dinner' })).toMatchObject({ meal: { name: 'Pasta' } });
    await expect(
      new FillSlot(
        menus,
        new InMemoryMealCatalog([pasta]),
        { today: () => '2026-12-21' },
        new NoServedHistory(),
        Math.random,
      ).run({
        week: '2026-12-14',
        date: '2026-12-17',
        mealtime: 'dinner',
      }),
    ).rejects.toThrow(WeekNotOpenError);
  });

  it('does not fill a slot with a meal served within its repeat gap', async () => {
    const lentejas = entry('Lentejas', { repeatGap: 2 });
    await menus.save(WeekMenu.generate(nextWeek, new Map()));
    const history = { lastServedBefore: async () => new Map([[lentejas.meal.id.value, WeekId.from('2026-12-14')]]) };
    const fill = new FillSlot(menus, new InMemoryMealCatalog([lentejas]), clock, history, Math.random);

    await expect(fill.run(fridayInput)).rejects.toThrow(NoMealFitsError);
  });
});
