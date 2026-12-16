import { beforeEach, describe, expect, it } from 'vitest';
import { MealId } from '../../shared-kernel/MealId.ts';
import { mealtimeValues } from '../../shared-kernel/Mealtime.ts';
import { SlotRef } from '../../shared-kernel/SlotRef.ts';
import { weekdayValues } from '../../shared-kernel/Weekday.ts';
import { WeekId } from '../../shared-kernel/WeekId.ts';
import type { CatalogEntry } from '../domain/MealCatalog.ts';
import { PlannableMeal, type PlannableMealDetails } from '../domain/PlannableMeal.ts';
import { SlotNotInWeekError } from '../domain/SlotNotInWeekError.ts';
import { WeekMenu } from '../domain/WeekMenu.ts';
import { WeekMenuNotFoundError } from '../domain/WeekMenuNotFoundError.ts';
import { WeekNotOpenError } from '../domain/WeekNotOpenError.ts';
import { InMemoryMealCatalog } from '../infrastructure/InMemoryMealCatalog.ts';
import { InMemoryWeekMenuRepository } from '../infrastructure/InMemoryWeekMenuRepository.ts';
import { InMemoryServedHistory } from '../infrastructure/InMemoryServedHistory.ts';
import { SuggestMeals } from './SuggestMeals.ts';

const entry = (name: string, category: string, overrides: Partial<PlannableMealDetails> = {}): CatalogEntry => ({
  name,
  category,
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
const mondayLunch = { week: '2026-12-21', date: '2026-12-21', mealtime: 'lunch' } as const;
const firstInOrder = () => 0;

describe('SuggestMeals', () => {
  let menus: InMemoryWeekMenuRepository;

  beforeEach(() => {
    menus = new InMemoryWeekMenuRepository();
  });

  const suggest = (entries: CatalogEntry[]) =>
    new SuggestMeals(menus, new InMemoryMealCatalog(entries), clock, new InMemoryServedHistory(menus), firstInOrder);

  it('suggests meals not in the week, the category of the slot first', async () => {
    const lentejas = entry('Lentejas', 'green');
    const pizza = entry('Pizza casera', 'red');
    const garbanzos = entry('Garbanzos', 'green');
    const tortilla = entry('Tortilla', 'blue');
    await menus.save(
      WeekMenu.generate(
        nextWeek,
        new Map([
          [SlotRef.from('2026-12-21', 'lunch').key, lentejas.meal.id],
          [SlotRef.from('2026-12-24', 'dinner').key, tortilla.meal.id],
        ]),
      ),
    );

    const suggestions = await suggest([lentejas, pizza, garbanzos, tortilla]).run(mondayLunch);

    expect(suggestions).toEqual([
      {
        meal: { id: garbanzos.meal.id.value, name: 'Garbanzos', category: 'green' },
        sameCategory: true,
        weeksSinceServed: null,
        warnings: [],
      },
      {
        meal: { id: pizza.meal.id.value, name: 'Pizza casera', category: 'red' },
        sameCategory: false,
        weeksSinceServed: null,
        warnings: [],
      },
    ]);
  });

  it('has no category to match for a slot without a meal', async () => {
    await menus.save(WeekMenu.generate(nextWeek, new Map()));

    const suggestions = await suggest([entry('Garbanzos', 'green')]).run(mondayLunch);

    expect(suggestions.map(({ sameCategory }) => sameCategory)).toEqual([false]);
  });

  it('rejects a week that is not open', async () => {
    await expect(suggest([]).run({ ...mondayLunch, week: '2026-12-07', date: '2026-12-07' })).rejects.toThrow(
      WeekNotOpenError,
    );
  });

  it('rejects a week without a menu', async () => {
    await expect(suggest([]).run(mondayLunch)).rejects.toThrow(WeekMenuNotFoundError);
  });

  it('rejects a slot of another week', async () => {
    await menus.save(WeekMenu.generate(nextWeek, new Map()));

    await expect(suggest([]).run({ ...mondayLunch, date: '2026-12-28' })).rejects.toThrow(SlotNotInWeekError);
  });
});
