import { beforeEach, describe, expect, it } from 'vitest';
import { MealId } from '../../shared-kernel/MealId.ts';
import { SlotRef } from '../../shared-kernel/SlotRef.ts';
import { WeekId } from '../../shared-kernel/WeekId.ts';
import { MenuAlreadyConfirmedError } from '../domain/MenuAlreadyConfirmedError.ts';
import { PlannableMeal } from '../domain/PlannableMeal.ts';
import { WeekMenu } from '../domain/WeekMenu.ts';
import { WeekNotOpenError } from '../domain/WeekNotOpenError.ts';
import { InMemoryMealCatalog } from '../infrastructure/InMemoryMealCatalog.ts';
import { InMemoryWeekMenuRepository } from '../infrastructure/InMemoryWeekMenuRepository.ts';
import { RecordingWeekMenuEventPublisher } from '../infrastructure/RecordingWeekMenuEventPublisher.ts';
import { InMemoryServedHistory } from '../infrastructure/InMemoryServedHistory.ts';
import { ChangeOpenWeekMenu } from './ChangeOpenWeekMenu.ts';
import { ConfirmWeekMenu } from './ConfirmWeekMenu.ts';

const currentWeek = WeekId.from('2026-12-14');
const nextWeek = WeekId.from('2026-12-21');
const lentejas = MealId.generate();
const catalog = new InMemoryMealCatalog([
  {
    name: 'Lentejas',
    category: 'green',
    meal: PlannableMeal.from({
      id: lentejas,
      active: true,
      mealtimes: [],
      weekdays: [],
      season: [],
      repeatGap: 2,
      fixed: false,
    }),
  },
]);

describe('ConfirmWeekMenu', () => {
  let menus: InMemoryWeekMenuRepository;

  beforeEach(() => {
    menus = new InMemoryWeekMenuRepository();
  });

  const confirmOn = (today: string) =>
    new ConfirmWeekMenu(
      new ChangeOpenWeekMenu(
        menus,
        catalog,
        { today: () => today },
        new InMemoryServedHistory(menus),
        new RecordingWeekMenuEventPublisher(),
      ),
    );

  it('Menu with unfilled slots confirmed', async () => {
    const menu = WeekMenu.generate(nextWeek, new Map([['2026-12-21 lunch', lentejas]]));
    await menus.save(menu);

    const view = await confirmOn('2026-12-20').run({ week: '2026-12-21' });

    expect(view.status).toBe('confirmed');
    expect(view.slots.find((slot) => slot.date === '2026-12-25' && slot.mealtime === 'dinner')?.state).toBe('unfilled');
    expect(await menus.findByWeek(nextWeek)).toEqual(menu.confirm());
  });

  it('Current week confirmed late', async () => {
    await menus.save(WeekMenu.generate(currentWeek, new Map()));

    const view = await confirmOn('2026-12-16').run({ week: '2026-12-14' });

    expect(view.status).toBe('confirmed');
    expect((await menus.findByWeek(currentWeek))?.status).toBe('confirmed');
  });

  it('rejects a menu that is already confirmed', async () => {
    await menus.save(WeekMenu.generate(nextWeek, new Map()).confirm());

    await expect(confirmOn('2026-12-20').run({ week: '2026-12-21' })).rejects.toThrow(MenuAlreadyConfirmedError);
  });

  it('rejects a week that is not open', async () => {
    await menus.save(WeekMenu.generate(WeekId.from('2026-12-07'), new Map()));

    await expect(confirmOn('2026-12-20').run({ week: '2026-12-07' })).rejects.toThrow(WeekNotOpenError);
  });

  it('keeps the pinned slots', async () => {
    const monday = SlotRef.from('2026-12-21', 'lunch');
    await menus.save(WeekMenu.generate(nextWeek, new Map([[monday.key, lentejas]])).pin(monday));

    const view = await confirmOn('2026-12-20').run({ week: '2026-12-21' });

    expect(view.slots[0]).toMatchObject({ pinned: true });
  });
});
