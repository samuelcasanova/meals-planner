import { beforeEach, describe, expect, it } from 'vitest';
import { MealId } from '../../shared-kernel/MealId.ts';
import { WeekId } from '../../shared-kernel/WeekId.ts';
import { PlannableMeal } from '../domain/PlannableMeal.ts';
import { SlotHasNoMealError } from '../domain/SlotHasNoMealError.ts';
import { WeekMenu } from '../domain/WeekMenu.ts';
import { WeekMenuNotFoundError } from '../domain/WeekMenuNotFoundError.ts';
import { WeekNotOpenError } from '../domain/WeekNotOpenError.ts';
import { InMemoryMealCatalog } from '../infrastructure/InMemoryMealCatalog.ts';
import { InMemoryWeekMenuRepository } from '../infrastructure/InMemoryWeekMenuRepository.ts';
import { RecordingWeekMenuEventPublisher } from '../infrastructure/RecordingWeekMenuEventPublisher.ts';
import { InMemoryServedHistory } from '../infrastructure/InMemoryServedHistory.ts';
import { ChangeOpenWeekMenu } from './ChangeOpenWeekMenu.ts';
import { PinSlot } from './PinSlot.ts';
import { UnpinSlot } from './UnpinSlot.ts';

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

describe('PinSlot and UnpinSlot', () => {
  let menus: InMemoryWeekMenuRepository;
  const monday = { date: '2026-12-21', mealtime: 'lunch' } as const;

  beforeEach(async () => {
    menus = new InMemoryWeekMenuRepository();
    const next = WeekId.from('2026-12-21');
    await menus.save(WeekMenu.generate(next, new Map([['2026-12-21 lunch', lentejas]])));
    await menus.save(WeekMenu.generate(WeekId.from('2026-12-14'), new Map()));
  });

  const changeOn = (today: string) =>
    new ChangeOpenWeekMenu(
      menus,
      catalog,
      { today: () => today },
      new InMemoryServedHistory(menus),
      new RecordingWeekMenuEventPublisher(),
    );
  const pinOn = (today: string) => new PinSlot(changeOn(today));
  const unpinOn = (today: string) => new UnpinSlot(changeOn(today));

  it('Pin keeps the meal', async () => {
    const view = await pinOn('2026-12-20').run({ week: '2026-12-21', ...monday });

    expect(view.slots[0]).toMatchObject({ state: 'meal', pinned: true, meal: { name: 'Lentejas' } });
    expect((await menus.findByWeek(WeekId.from('2026-12-21')))?.pinnedMealIds().size).toBe(1);
  });

  it('unpins a pinned slot', async () => {
    await pinOn('2026-12-20').run({ week: '2026-12-21', ...monday });

    const view = await unpinOn('2026-12-20').run({ week: '2026-12-21', ...monday });

    expect(view.slots[0]).toMatchObject({ pinned: false });
  });

  it('Current week slot pinned', async () => {
    const view = await pinOn('2026-12-21').run({ week: '2026-12-21', ...monday });

    expect(view.slots[0]).toMatchObject({ pinned: true });
  });

  it('Past week is read-only', async () => {
    await expect(pinOn('2026-12-21').run({ week: '2026-12-14', ...monday, date: '2026-12-14' })).rejects.toThrow(
      WeekNotOpenError,
    );
  });

  it('Pin before generating', async () => {
    await expect(
      pinOn('2026-12-20').run({ week: '2026-12-28', date: '2026-12-28', mealtime: 'lunch' }),
    ).rejects.toThrow(WeekNotOpenError);
    await expect(
      pinOn('2026-12-27').run({ week: '2026-12-28', date: '2026-12-28', mealtime: 'lunch' }),
    ).rejects.toThrow(WeekMenuNotFoundError);
  });

  it('Unfilled slot cannot be pinned', async () => {
    await expect(
      pinOn('2026-12-20').run({ week: '2026-12-21', date: '2026-12-25', mealtime: 'dinner' }),
    ).rejects.toThrow(SlotHasNoMealError);
  });
});
