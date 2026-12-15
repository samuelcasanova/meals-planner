import { WeekId } from '../../shared-kernel/WeekId.ts';
import type { Clock } from '../domain/Clock.ts';
import type { CatalogEntry, MealCatalog } from '../domain/MealCatalog.ts';
import { OpenWeeks } from '../domain/OpenWeeks.ts';
import type { ServedHistory } from '../domain/ServedHistory.ts';
import type { WeekMenu } from '../domain/WeekMenu.ts';
import { WeekMenuNotFoundError } from '../domain/WeekMenuNotFoundError.ts';
import type { WeekMenuRepository } from '../domain/WeekMenuRepository.ts';
import { WeekNotOpenError } from '../domain/WeekNotOpenError.ts';
import { toWeekMenuView, type WeekMenuView } from './WeekMenuView.ts';

export class ChangeOpenWeekMenu {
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

  async run(
    week: string,
    change: (menu: WeekMenu, entries: readonly CatalogEntry[]) => WeekMenu | Promise<WeekMenu>,
  ): Promise<WeekMenuView> {
    const weekId = WeekId.from(week);
    if (!OpenWeeks.at(this.clock).isOpen(weekId)) throw new WeekNotOpenError(weekId.value);
    const menu = await this.menus.findByWeek(weekId);
    if (menu === undefined) throw new WeekMenuNotFoundError(weekId.value);

    const entries = await this.catalog.all();
    const changed = await change(menu, entries);
    await this.menus.save(changed);
    return toWeekMenuView(changed, entries, await this.history.lastServedBefore(weekId));
  }
}
