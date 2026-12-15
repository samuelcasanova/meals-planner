import { describe, expect, it } from 'vitest';
import { MealId } from '../../shared-kernel/MealId.ts';
import { WeekId } from '../../shared-kernel/WeekId.ts';
import { WeekMenu } from '../domain/WeekMenu.ts';
import { InMemoryServedHistory } from '../infrastructure/InMemoryServedHistory.ts';
import { InMemoryWeekMenuRepository } from '../infrastructure/InMemoryWeekMenuRepository.ts';
import { FindMealUse } from './FindMealUse.ts';

const currentWeek = WeekId.from('2026-12-14');
const nextWeek = WeekId.from('2026-12-21');
const clock = { today: () => '2026-12-20' };
const lentejas = MealId.generate();

const holding = (week: WeekId, mealId: MealId) => WeekMenu.generate(week, new Map([[`${week.value} lunch`, mealId]]));

const findUse = (menus: InMemoryWeekMenuRepository) => new FindMealUse(menus, clock, new InMemoryServedHistory(menus));

describe('FindMealUse', () => {
  it("Meal in an open week's draft is in use", async () => {
    const menus = new InMemoryWeekMenuRepository();
    await menus.save(holding(nextWeek, lentejas));

    expect(await findUse(menus).run({ mealId: lentejas.value })).toBe('open-week');
  });

  it('Meal served long ago is in use', async () => {
    const menus = new InMemoryWeekMenuRepository();
    await menus.save(holding(WeekId.from('2025-10-27'), lentejas).confirm());

    expect(await findUse(menus).run({ mealId: lentejas.value })).toBe('served');
  });

  it('Meal only in a past draft is not in use', async () => {
    const menus = new InMemoryWeekMenuRepository();
    await menus.save(holding(WeekId.from('2026-12-07'), lentejas));

    expect(await findUse(menus).run({ mealId: lentejas.value })).toBeUndefined();
  });

  it("puts served before an open week's draft", async () => {
    const menus = new InMemoryWeekMenuRepository();
    await menus.save(holding(currentWeek, lentejas).confirm());
    await menus.save(holding(nextWeek, lentejas));

    expect(await findUse(menus).run({ mealId: lentejas.value })).toBe('served');
  });

  it('finds a draft of the current week', async () => {
    const menus = new InMemoryWeekMenuRepository();
    await menus.save(holding(currentWeek, lentejas));

    expect(await findUse(menus).run({ mealId: lentejas.value })).toBe('open-week');
  });

  it('is not in use when no menu holds the meal', async () => {
    const menus = new InMemoryWeekMenuRepository();
    await menus.save(holding(nextWeek, MealId.generate()));

    expect(await findUse(menus).run({ mealId: lentejas.value })).toBeUndefined();
  });
});
