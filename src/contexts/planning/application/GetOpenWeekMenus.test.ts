import { describe, expect, it } from 'vitest';
import { MealId } from '../../shared-kernel/MealId.ts';
import { WeekId } from '../../shared-kernel/WeekId.ts';
import type { CatalogEntry } from '../domain/MealCatalog.ts';
import { PlannableMeal } from '../domain/PlannableMeal.ts';
import { WeekMenu } from '../domain/WeekMenu.ts';
import { InMemoryWeekMenuRepository } from '../infrastructure/InMemoryWeekMenuRepository.ts';
import { GetOpenWeekMenus } from './GetOpenWeekMenus.ts';

const sunday = { today: () => '2026-12-20' };

describe('GetOpenWeekMenus', () => {
  it('gives the current and next week, with no menu where none was generated', async () => {
    const result = await new GetOpenWeekMenus(new InMemoryWeekMenuRepository(), { all: async () => [] }, sunday).run();

    expect(result).toEqual({
      current: { week: '2026-12-14', menu: null },
      next: { week: '2026-12-21', menu: null },
    });
  });

  it('Renamed meal', async () => {
    const id = MealId.generate();
    const renamed: CatalogEntry = {
      name: 'Lentejas con chorizo',
      category: 'red',
      meal: PlannableMeal.from({ id, active: false, mealtimes: [], weekdays: [], season: [], repeatGap: 2 }),
    };
    const menus = new InMemoryWeekMenuRepository();
    await menus.save(WeekMenu.generate(WeekId.from('2026-12-21'), new Map([['2026-12-21 lunch', id]])));

    const { next } = await new GetOpenWeekMenus(menus, { all: async () => [renamed] }, sunday).run();

    expect(next.menu!.slots[0]).toEqual({
      date: '2026-12-21',
      mealtime: 'lunch',
      state: 'meal',
      pinned: false,
      meal: { id: id.value, name: 'Lentejas con chorizo', category: 'red' },
    });
  });

  it('Deactivated meal stays', async () => {
    const id = MealId.generate();
    const deactivated: CatalogEntry = {
      name: 'Lentejas',
      category: 'green',
      meal: PlannableMeal.from({ id, active: false, mealtimes: [], weekdays: [], season: [], repeatGap: 2 }),
    };
    const menus = new InMemoryWeekMenuRepository();
    await menus.save(WeekMenu.generate(WeekId.from('2026-12-21'), new Map([['2026-12-21 lunch', id]])));

    const { next } = await new GetOpenWeekMenus(menus, { all: async () => [deactivated] }, sunday).run();

    expect(next.menu!.slots[0]).toMatchObject({ state: 'meal', meal: { name: 'Lentejas' } });
  });
});
