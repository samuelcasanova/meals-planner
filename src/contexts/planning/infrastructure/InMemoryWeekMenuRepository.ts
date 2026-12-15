import type { WeekId } from '../../shared-kernel/WeekId.ts';
import type { WeekMenu } from '../domain/WeekMenu.ts';
import type { WeekMenuRepository } from '../domain/WeekMenuRepository.ts';

export class InMemoryWeekMenuRepository implements WeekMenuRepository {
  private readonly menus = new Map<string, WeekMenu>();

  async save(menu: WeekMenu): Promise<void> {
    this.menus.set(menu.week.value, menu);
  }

  all(): WeekMenu[] {
    return [...this.menus.values()];
  }

  async findByWeek(week: WeekId): Promise<WeekMenu | undefined> {
    return this.menus.get(week.value);
  }
}
