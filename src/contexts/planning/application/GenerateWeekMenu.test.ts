import { beforeEach, describe, expect, it } from 'vitest';
import { MealId } from '../../shared-kernel/MealId.ts';
import { mealtimeValues } from '../../shared-kernel/Mealtime.ts';
import { weekdayValues } from '../../shared-kernel/Weekday.ts';
import { WeekId } from '../../shared-kernel/WeekId.ts';
import type { CatalogEntry, MealCatalog } from '../domain/MealCatalog.ts';
import { PlannableMeal, type PlannableMealDetails } from '../domain/PlannableMeal.ts';
import { WeekNotNextError } from '../domain/WeekNotNextError.ts';
import { InMemoryWeekMenuRepository } from '../infrastructure/InMemoryWeekMenuRepository.ts';
import { GenerateWeekMenu } from './GenerateWeekMenu.ts';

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

const catalogOf = (entries: CatalogEntry[]): MealCatalog => ({ all: async () => entries });
const sunday = { today: () => '2026-12-20' };

describe('GenerateWeekMenu', () => {
  let menus: InMemoryWeekMenuRepository;

  beforeEach(() => {
    menus = new InMemoryWeekMenuRepository();
  });

  const generator = (entries: CatalogEntry[]) => new GenerateWeekMenu(menus, catalogOf(entries), sunday, Math.random);

  it('creates a draft for the next week with a meal in every slot', async () => {
    const entries = Array.from({ length: 30 }, (_, index) => entry(`Plato ${index}`));

    const view = await generator(entries).run({ week: '2026-12-21' });

    expect(view.week).toBe('2026-12-21');
    expect(view.status).toBe('draft');
    expect(view.slots).toHaveLength(14);
    expect(new Set(view.slots.map((slot) => slot.meal?.id)).size).toBe(14);
    expect(view.slots[0]).toMatchObject({ date: '2026-12-21', mealtime: 'lunch', state: 'meal', pinned: false });
  });

  it('rejects the current week', async () => {
    await expect(generator([]).run({ week: '2026-12-14' })).rejects.toThrow(WeekNotNextError);
    expect(await menus.findByWeek(WeekId.from('2026-12-14'))).toBeUndefined();
  });

  it('saves the menu with its unfilled slots', async () => {
    const view = await generator([entry('Paella', { mealtimes: ['lunch'], weekdays: ['sunday'] })]).run({
      week: '2026-12-21',
    });

    const saved = await menus.findByWeek(WeekId.from('2026-12-21'));

    expect(view.slots.filter((slot) => slot.state === 'unfilled')).toHaveLength(13);
    expect(saved?.slots.filter(({ state }) => state.kind === 'unfilled')).toHaveLength(13);
  });
});
