import { MealId } from '../../shared-kernel/MealId.ts';
import type { Clock } from '../domain/Clock.ts';
import { OpenWeeks } from '../domain/OpenWeeks.ts';
import type { ServedHistory } from '../domain/ServedHistory.ts';
import type { WeekMenuRepository } from '../domain/WeekMenuRepository.ts';

export type MealUse = 'served' | 'open-week';

export class FindMealUse {
  private readonly menus: WeekMenuRepository;
  private readonly clock: Clock;
  private readonly history: ServedHistory;

  constructor(menus: WeekMenuRepository, clock: Clock, history: ServedHistory) {
    this.menus = menus;
    this.clock = clock;
    this.history = history;
  }

  async run(input: { mealId: string }): Promise<MealUse | undefined> {
    const mealId = MealId.from(input.mealId);
    if (await this.history.isServed(mealId)) return 'served';

    const { current, next } = OpenWeeks.at(this.clock);
    for (const week of [current, next]) {
      const menu = await this.menus.findByWeek(week);
      if (menu?.status === 'draft' && menu.mealIds().has(mealId.value)) return 'open-week';
    }
    return undefined;
  }
}
