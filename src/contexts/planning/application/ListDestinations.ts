import type { SlotRef } from '../../shared-kernel/SlotRef.ts';
import type { Clock } from '../domain/Clock.ts';
import type { MealCatalog } from '../domain/MealCatalog.ts';
import type { ServedHistory } from '../domain/ServedHistory.ts';
import type { WeekMenuRepository } from '../domain/WeekMenuRepository.ts';
import type { DestinationView } from './DestinationView.ts';
import { OpenWeekMenuLoader } from './OpenWeekMenuLoader.ts';
import { slotOf, type SlotInput } from './SlotInput.ts';
import { toWeekMenuView, type SlotView, type WeekMenuView } from './WeekMenuView.ts';

const slotViewAt = (view: WeekMenuView, ref: SlotRef): SlotView =>
  view.slots.find((slot) => slot.date === ref.date && slot.mealtime === ref.mealtime)!;

export class ListDestinations {
  private readonly loader: OpenWeekMenuLoader;

  constructor(menus: WeekMenuRepository, catalog: MealCatalog, clock: Clock, history: ServedHistory) {
    this.loader = new OpenWeekMenuLoader(menus, catalog, clock, history);
  }

  async run(input: SlotInput): Promise<DestinationView[]> {
    const from = slotOf(input);
    const { menu, entries, served } = await this.loader.load(input.week);
    const current = toWeekMenuView(menu, entries, served);

    return menu.slots
      .filter(({ ref }) => !ref.equals(from))
      .map(({ ref: to }) => {
        const moved = toWeekMenuView(menu.move(from, to), entries, served);
        const { date, mealtime, state, meal } = slotViewAt(current, to);
        return {
          date,
          mealtime,
          state,
          meal,
          movedWarnings: slotViewAt(moved, to).warnings,
          swappedWarnings: slotViewAt(moved, from).warnings,
        };
      });
  }
}
