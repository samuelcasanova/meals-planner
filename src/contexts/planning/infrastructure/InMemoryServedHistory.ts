import type { MealId } from '../../shared-kernel/MealId.ts';
import type { WeekId } from '../../shared-kernel/WeekId.ts';
import type { ServedHistory } from '../domain/ServedHistory.ts';
import type { InMemoryWeekMenuRepository } from './InMemoryWeekMenuRepository.ts';

export class InMemoryServedHistory implements ServedHistory {
  private readonly menus: InMemoryWeekMenuRepository;

  constructor(menus: InMemoryWeekMenuRepository) {
    this.menus = menus;
  }

  async lastServedBefore(week: WeekId): Promise<ReadonlyMap<string, WeekId>> {
    const served = new Map<string, WeekId>();
    const confirmedBefore = this.menus
      .all()
      .filter((menu) => menu.status === 'confirmed' && menu.week.value < week.value)
      .sort((a, b) => a.week.value.localeCompare(b.week.value));
    for (const menu of confirmedBefore) {
      for (const mealId of menu.mealIds()) served.set(mealId, menu.week);
    }
    return served;
  }

  async isServed(mealId: MealId): Promise<boolean> {
    return this.menus.all().some((menu) => menu.status === 'confirmed' && menu.mealIds().has(mealId.value));
  }
}
