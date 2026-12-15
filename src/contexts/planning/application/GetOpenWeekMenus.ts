import type { Clock } from '../domain/Clock.ts';
import type { MealCatalog } from '../domain/MealCatalog.ts';
import { OpenWeeks } from '../domain/OpenWeeks.ts';
import type { ServedHistory } from '../domain/ServedHistory.ts';
import type { WeekMenuRepository } from '../domain/WeekMenuRepository.ts';
import type { WeekId } from '../../shared-kernel/WeekId.ts';
import { toWeekMenuView, type WeekMenuView } from './WeekMenuView.ts';

export interface OpenWeekView {
  week: string;
  menu: WeekMenuView | null;
}

export class GetOpenWeekMenus {
  private readonly menus: WeekMenuRepository;
  private readonly catalog: MealCatalog;
  private readonly clock: Clock;
  private readonly history: ServedHistory;

  constructor(menus: WeekMenuRepository, catalog: MealCatalog, clock: Clock, history: ServedHistory) {
    this.menus = menus;
    this.catalog = catalog;
    this.clock = clock;
    this.history = history;
  }

  async run(): Promise<{ current: OpenWeekView; next: OpenWeekView }> {
    const { current, next } = OpenWeeks.at(this.clock);
    const entries = await this.catalog.all();
    const viewOf = async (week: WeekId): Promise<OpenWeekView> => {
      const menu = await this.menus.findByWeek(week);
      if (menu === undefined) return { week: week.value, menu: null };
      return { week: week.value, menu: toWeekMenuView(menu, entries, await this.history.lastServedBefore(week)) };
    };
    return { current: await viewOf(current), next: await viewOf(next) };
  }
}
