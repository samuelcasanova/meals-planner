import type { Clock } from '../domain/Clock.ts';
import type { MealCatalog } from '../domain/MealCatalog.ts';
import { OpenWeeks } from '../domain/OpenWeeks.ts';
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

  constructor(menus: WeekMenuRepository, catalog: MealCatalog, clock: Clock) {
    this.menus = menus;
    this.catalog = catalog;
    this.clock = clock;
  }

  async run(): Promise<{ current: OpenWeekView; next: OpenWeekView }> {
    const { current, next } = OpenWeeks.at(this.clock);
    const entries = await this.catalog.all();
    const viewOf = async (week: WeekId): Promise<OpenWeekView> => {
      const menu = await this.menus.findByWeek(week);
      return { week: week.value, menu: menu === undefined ? null : toWeekMenuView(menu, entries) };
    };
    return { current: await viewOf(current), next: await viewOf(next) };
  }
}
