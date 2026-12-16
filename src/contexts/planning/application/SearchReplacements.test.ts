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
import { SearchReplacements } from './SearchReplacements.ts';
import { SuggestMeals } from './SuggestMeals.ts';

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
const fridayDinner = { week: '2026-12-21', date: '2026-12-25', mealtime: 'dinner' } as const;

describe('SearchReplacements', () => {
  let menus: InMemoryWeekMenuRepository;

  beforeEach(() => {
    menus = new InMemoryWeekMenuRepository();
  });

  const search = (entries: CatalogEntry[]) =>
    new SearchReplacements(menus, new InMemoryMealCatalog(entries), clock, new InMemoryServedHistory(menus));
  const namesOf = (found: { meal: { name: string } }[]) => found.map(({ meal }) => meal.name);

  it('Replacement found beyond the suggestions', async () => {
    const paella = entry('Paella', { mealtimes: ['lunch'] });
    const fitting = ['Sopa', 'Ensalada', 'Gazpacho', 'Tortilla', 'Pisto'].map((name) => entry(name));
    const entries = [paella, ...fitting];
    await menus.save(WeekMenu.generate(nextWeek, new Map()));

    const suggested = await new SuggestMeals(
      menus,
      new InMemoryMealCatalog(entries),
      clock,
      new InMemoryServedHistory(menus),
      () => 0,
    ).run(fridayDinner);
    const found = await search(entries).run({ ...fridayDinner, search: 'paella' });

    expect(namesOf(suggested)).not.toContain('Paella');
    expect(found).toEqual([
      {
        meal: { id: paella.meal.id.value, name: 'Paella', category: 'green' },
        sameCategory: false,
        weeksSinceServed: null,
        warnings: ['mealtime'],
      },
    ]);
  });

  it('Latest week served counts', async () => {
    const lentejas = entry('Lentejas');
    await menus.save(
      WeekMenu.generate(WeekId.from('2026-11-09'), new Map([['2026-11-09 lunch', lentejas.meal.id]])).confirm(),
    );
    await menus.save(
      WeekMenu.generate(WeekId.from('2026-12-07'), new Map([['2026-12-07 lunch', lentejas.meal.id]])).confirm(),
    );
    await menus.save(WeekMenu.generate(nextWeek, new Map()));

    const found = await search([lentejas]).run({ ...fridayDinner, search: 'lentejas' });

    expect(found).toMatchObject([{ meal: { name: 'Lentejas' }, weeksSinceServed: 2 }]);
  });

  it('Search leaves out meals in the week', async () => {
    const lentejas = entry('Lentejas');
    const conArroz = entry('Lentejas con arroz');
    await menus.save(
      WeekMenu.generate(nextWeek, new Map([[SlotRef.from('2026-12-21', 'lunch').key, lentejas.meal.id]])),
    );

    const found = await search([lentejas, conArroz]).run({ ...fridayDinner, search: 'lentejas' });

    expect(namesOf(found)).toEqual(['Lentejas con arroz']);
  });

  it('leaves out inactive meals and gives the rest in alphabetical order', async () => {
    await menus.save(WeekMenu.generate(nextWeek, new Map()));

    const found = await search([entry('Judías'), entry('Judías verdes'), entry('Judiones', { active: false })]).run({
      ...fridayDinner,
      search: 'judi',
    });

    expect(namesOf(found)).toEqual(['Judías', 'Judías verdes']);
  });

  it('matches the category of the meal in the slot', async () => {
    const lentejas = entry('Lentejas');
    const pizza = { ...entry('Pizza casera'), category: 'red' };
    await menus.save(
      WeekMenu.generate(nextWeek, new Map([[SlotRef.from('2026-12-25', 'dinner').key, lentejas.meal.id]])),
    );

    const found = await search([lentejas, pizza, entry('Tortilla')]).run({ ...fridayDinner, search: '' });

    expect(found.map(({ meal, sameCategory }) => [meal.name, sameCategory])).toEqual([
      ['Pizza casera', false],
      ['Tortilla', true],
    ]);
  });

  it('rejects a week that is not open, a week without a menu and a slot of another week', async () => {
    await expect(
      search([]).run({ ...fridayDinner, week: '2026-12-07', date: '2026-12-07', search: '' }),
    ).rejects.toThrow(WeekNotOpenError);
    await expect(search([]).run({ ...fridayDinner, search: '' })).rejects.toThrow(WeekMenuNotFoundError);
    await menus.save(WeekMenu.generate(nextWeek, new Map()));
    await expect(search([]).run({ ...fridayDinner, date: '2026-12-28', search: '' })).rejects.toThrow(
      SlotNotInWeekError,
    );
  });
});
