import type { Clock } from '../domain/Clock.ts';
import type { CatalogEntry, MealCatalog } from '../domain/MealCatalog.ts';
import type { ServedHistory } from '../domain/ServedHistory.ts';
import type { WeekMenu } from '../domain/WeekMenu.ts';
import type { WeekMenuEventPublisher } from '../domain/WeekMenuEventPublisher.ts';
import type { WeekMenuRepository } from '../domain/WeekMenuRepository.ts';
import type { WeekId } from '../../shared-kernel/WeekId.ts';
import { OpenWeekMenuLoader } from './OpenWeekMenuLoader.ts';
import { toWeekMenuView, type WeekMenuView } from './WeekMenuView.ts';

export class ChangeOpenWeekMenu {
  private readonly menus: WeekMenuRepository;
  private readonly loader: OpenWeekMenuLoader;
  private readonly publisher: WeekMenuEventPublisher;

  constructor(
    menus: WeekMenuRepository,
    catalog: MealCatalog,
    clock: Clock,
    history: ServedHistory,
    publisher: WeekMenuEventPublisher,
  ) {
    this.menus = menus;
    this.publisher = publisher;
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
    const event = changed.deriveEventSince(menu);
    if (event !== undefined) await this.publisher.publish(event);
    return toWeekMenuView(changed, entries, served);
  }
}
