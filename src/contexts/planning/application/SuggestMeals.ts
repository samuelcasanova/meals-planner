import type { Clock } from '../domain/Clock.ts';
import type { MealCatalog } from '../domain/MealCatalog.ts';
import { MealSuggester } from '../domain/MealSuggester.ts';
import type { ServedHistory } from '../domain/ServedHistory.ts';
import type { WeekMenuRepository } from '../domain/WeekMenuRepository.ts';
import { categoryAt, OpenWeekMenuLoader } from './OpenWeekMenuLoader.ts';
import { slotOf, type SlotInput } from './SlotInput.ts';
import { toReplacementView, type ReplacementView } from './ReplacementView.ts';

export class SuggestMeals {
  private readonly loader: OpenWeekMenuLoader;
  private readonly random: () => number;

  constructor(
    menus: WeekMenuRepository,
    catalog: MealCatalog,
    clock: Clock,
    history: ServedHistory,
    random: () => number,
  ) {
    this.loader = new OpenWeekMenuLoader(menus, catalog, clock, history);
    this.random = random;
  }

  async run(input: SlotInput): Promise<ReplacementView[]> {
    const slot = slotOf(input);
    const loaded = await this.loader.load(input.week);
    const { menu, entries, served } = loaded;

    return new MealSuggester()
      .suggest(entries, slot, categoryAt(loaded, slot), menu.mealIds(), served, this.random)
      .map(toReplacementView);
  }
}
