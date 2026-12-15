import type { Clock } from '../domain/Clock.ts';
import type { CatalogEntry, MealCatalog } from '../domain/MealCatalog.ts';
import type { ServedHistory } from '../domain/ServedHistory.ts';
import type { WeekMenu } from '../domain/WeekMenu.ts';
import type { WeekMenuRepository } from '../domain/WeekMenuRepository.ts';
import type { WeekId } from '../../shared-kernel/WeekId.ts';
import { OpenWeekMenuLoader } from './OpenWeekMenuLoader.ts';
import { toWeekMenuView, type WeekMenuView } from './WeekMenuView.ts';

export class ChangeOpenWeekMenu {
  private readonly menus: WeekMenuRepository;
  private readonly loader: OpenWeekMenuLoader;

  constructor(menus: WeekMenuRepository, catalog: MealCatalog, clock: Clock, history: ServedHistory) {
    this.menus = menus;
    this.loader = new OpenWeekMenuLoader(menus, catalog, clock, history);
  }

  async run(
    week: string,
    change: (
      menu: WeekMenu,
      entries: readonly CatalogEntry[],
      served: ReadonlyMap<string, WeekId>,
    ) => WeekMenu | Promise<WeekMenu>,
  ): Promise<WeekMenuView> {
    const { menu, entries, served } = await this.loader.load(week);
    const changed = await change(menu, entries, served);
    await this.menus.save(changed);
    return toWeekMenuView(changed, entries, served);
  }
}
