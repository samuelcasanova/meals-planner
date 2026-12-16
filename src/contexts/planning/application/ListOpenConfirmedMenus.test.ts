import { describe, expect, it } from 'vitest';
import { MealId } from '../../shared-kernel/MealId.ts';
import { WeekId } from '../../shared-kernel/WeekId.ts';
import { WeekMenu } from '../domain/WeekMenu.ts';
import { InMemoryWeekMenuRepository } from '../infrastructure/InMemoryWeekMenuRepository.ts';
import { ListOpenConfirmedMenus } from './ListOpenConfirmedMenus.ts';

const pastWeek = WeekId.from('2026-12-07');
const currentWeek = WeekId.from('2026-12-14');
const nextWeek = WeekId.from('2026-12-21');

describe('ListOpenConfirmedMenus', () => {
  const setup = () => {
    const menus = new InMemoryWeekMenuRepository();
    return { menus, list: new ListOpenConfirmedMenus(menus, { today: () => '2026-12-16' }) };
  };
  const draft = (week: WeekId) => WeekMenu.generate(week, new Map([[`${week.value} lunch`, MealId.from('lentejas')]]));

  it('leaves drafts and past weeks out', async () => {
    const { menus, list } = setup();
    await menus.save(draft(pastWeek).confirm());
    await menus.save(draft(currentWeek));
    await menus.save(draft(nextWeek).confirm());

    expect((await list.run()).map(({ week }) => week)).toEqual([nextWeek.value]);
  });

  it('lists the current and the next week with the same slots as the events', async () => {
    const { menus, list } = setup();
    for (const week of [currentWeek, nextWeek]) await menus.save(draft(week).confirm());

    expect(await list.run()).toEqual(
      [currentWeek, nextWeek].map((week) => {
        const { slots } = draft(week).confirm().deriveEventSince(draft(week))!;
        return { week: week.value, slots };
      }),
    );
  });
});
