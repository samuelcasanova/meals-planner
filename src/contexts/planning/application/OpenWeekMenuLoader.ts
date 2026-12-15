import type { SlotRef } from '../../shared-kernel/SlotRef.ts';
import { WeekId } from '../../shared-kernel/WeekId.ts';
import type { Clock } from '../domain/Clock.ts';
import type { CatalogEntry, MealCatalog } from '../domain/MealCatalog.ts';
import { OpenWeeks } from '../domain/OpenWeeks.ts';
import type { ServedHistory } from '../domain/ServedHistory.ts';
import type { WeekMenu } from '../domain/WeekMenu.ts';
import { WeekMenuNotFoundError } from '../domain/WeekMenuNotFoundError.ts';
import type { WeekMenuRepository } from '../domain/WeekMenuRepository.ts';
import { WeekNotOpenError } from '../domain/WeekNotOpenError.ts';

export interface LoadedWeekMenu {
  menu: WeekMenu;
  entries: CatalogEntry[];
  served: ReadonlyMap<string, WeekId>;
}

export function categoryAt({ menu, entries }: LoadedWeekMenu, slot: SlotRef): string | undefined {
  const mealId = menu.mealAt(slot);
  return entries.find(({ meal }) => meal.id.value === mealId?.value)?.category;
}

export class OpenWeekMenuLoader {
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

  async load(week: string): Promise<LoadedWeekMenu> {
    const weekId = WeekId.from(week);
    if (!OpenWeeks.at(this.clock).isOpen(weekId)) throw new WeekNotOpenError(weekId.value);
    const menu = await this.menus.findByWeek(weekId);
    if (menu === undefined) throw new WeekMenuNotFoundError(weekId.value);

    return { menu, entries: await this.catalog.all(), served: await this.history.lastServedBefore(weekId) };
  }
}
