import type { Clock } from '../domain/Clock.ts';
import type { MealCatalog } from '../domain/MealCatalog.ts';
import type { ServedHistory } from '../domain/ServedHistory.ts';
import type { WeekMenuRepository } from '../domain/WeekMenuRepository.ts';
import type { DestinationView } from './DestinationView.ts';
import { OpenWeekMenuLoader } from './OpenWeekMenuLoader.ts';
import { slotOf, type SlotInput } from './SlotInput.ts';
import { toWeekMenuView, warningsAt } from './WeekMenuView.ts';

export class ListDestinations {
  private readonly loader: OpenWeekMenuLoader;

  constructor(menus: WeekMenuRepository, catalog: MealCatalog, clock: Clock, history: ServedHistory) {
    this.loader = new OpenWeekMenuLoader(menus, catalog, clock, history);
  }

  async run(input: SlotInput): Promise<DestinationView[]> {
    const from = slotOf(input);
    const { menu, entries, served } = await this.loader.load(input.week);
    const current = toWeekMenuView(menu, entries, served);

    return current.slots
      .filter(({ date, mealtime }) => date !== from.date || mealtime !== from.mealtime)
      .map(({ date, mealtime, state, meal }) => {
        const to = menu.slots.find(({ ref }) => ref.date === date && ref.mealtime === mealtime)!.ref;
        const moved = menu.move(from, to);
        return {
          date,
          mealtime,
          state,
          meal,
          movedWarnings: warningsAt(moved, to, entries, served),
          swappedWarnings: warningsAt(moved, from, entries, served),
        };
      });
  }
}
