import type { Clock } from '../domain/Clock.ts';
import type { MealCatalog } from '../domain/MealCatalog.ts';
import { MealSuggester } from '../domain/MealSuggester.ts';
import type { ServedHistory } from '../domain/ServedHistory.ts';
import type { WeekMenuRepository } from '../domain/WeekMenuRepository.ts';
import { categoryAt, OpenWeekMenuLoader } from './OpenWeekMenuLoader.ts';
import { slotOf, type SlotInput } from './SlotInput.ts';
import { toReplacementView, type ReplacementView } from './ReplacementView.ts';

export interface SearchReplacementsInput extends SlotInput {
  search: string;
}

export class SearchReplacements {
  private readonly loader: OpenWeekMenuLoader;
  private readonly catalog: MealCatalog;

  constructor(menus: WeekMenuRepository, catalog: MealCatalog, clock: Clock, history: ServedHistory) {
    this.loader = new OpenWeekMenuLoader(menus, catalog, clock, history);
    this.catalog = catalog;
  }

  async run(input: SearchReplacementsInput): Promise<ReplacementView[]> {
    const slot = slotOf(input);
    const loaded = await this.loader.load(input.week);
    const found = await this.catalog.search(input.search);

    return new MealSuggester()
      .findReplacements(found, slot, categoryAt(loaded, slot), loaded.menu.mealIds(), loaded.served)
      .map(toReplacementView);
  }
}
