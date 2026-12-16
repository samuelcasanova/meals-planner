import { beforeEach, describe, expect, it } from 'vitest';
import { MealId } from '../../shared-kernel/MealId.ts';
import { SlotRef } from '../../shared-kernel/SlotRef.ts';
import { WeekId } from '../../shared-kernel/WeekId.ts';
import { PlannableMeal } from '../domain/PlannableMeal.ts';
import { SlotHasMealError } from '../domain/SlotHasMealError.ts';
import type { WeekMenuEvent } from '../domain/WeekMenuEvent.ts';
import { WeekMenu } from '../domain/WeekMenu.ts';
import { InMemoryMealCatalog } from '../infrastructure/InMemoryMealCatalog.ts';
import { InMemoryServedHistory } from '../infrastructure/InMemoryServedHistory.ts';
import { InMemoryWeekMenuRepository } from '../infrastructure/InMemoryWeekMenuRepository.ts';
import { RecordingWeekMenuEventPublisher } from '../infrastructure/RecordingWeekMenuEventPublisher.ts';
import { ChangeOpenWeekMenu } from './ChangeOpenWeekMenu.ts';

const nextWeek = WeekId.from('2026-12-21');
const monday = SlotRef.from('2026-12-21', 'lunch');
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

describe('ChangeOpenWeekMenu', () => {
  let menus: InMemoryWeekMenuRepository;

  beforeEach(async () => {
    menus = new InMemoryWeekMenuRepository();
    await menus.save(WeekMenu.generate(nextWeek, new Map([[monday.key, lentejas]])));
  });

  const changeWith = (publisher: { publish(event: WeekMenuEvent): Promise<void> }) =>
    new ChangeOpenWeekMenu(menus, catalog, { today: () => '2026-12-20' }, new InMemoryServedHistory(menus), publisher);

  it('Menu already saved when the event arrives', async () => {
    const seenByPublisher: (string | undefined)[] = [];
    const change = changeWith({
      publish: async () => {
        seenByPublisher.push((await menus.findByWeek(nextWeek))?.status);
      },
    });

    await change.run(nextWeek.value, (menu) => menu.confirm());

    expect(seenByPublisher).toEqual(['confirmed']);
  });

  it('Nothing published when the change is rejected', async () => {
    const publisher = new RecordingWeekMenuEventPublisher();
    await changeWith(publisher).run(nextWeek.value, (menu) => menu.confirm());
    publisher.published.length = 0;

    await expect(
      changeWith(publisher).run(nextWeek.value, (menu) => menu.fill(monday, MealId.generate())),
    ).rejects.toThrow(SlotHasMealError);

    expect(publisher.published).toEqual([]);
  });

  it('publishes the event of the change', async () => {
    const publisher = new RecordingWeekMenuEventPublisher();

    await changeWith(publisher).run(nextWeek.value, (menu) => menu.confirm());

    expect(publisher.published).toMatchObject([{ type: 'MenuConfirmed', week: nextWeek.value }]);
  });

  it('publishes nothing for a change that produces no event', async () => {
    const publisher = new RecordingWeekMenuEventPublisher();

    await changeWith(publisher).run(nextWeek.value, (menu) => menu.pin(monday));

    expect(publisher.published).toEqual([]);
  });
});
