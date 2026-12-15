import type { Clock } from '../domain/Clock.ts';
import type { MealCatalog } from '../domain/MealCatalog.ts';
import { MealSuggester } from '../domain/MealSuggester.ts';
import type { ServedHistory } from '../domain/ServedHistory.ts';
import type { WeekMenuRepository } from '../domain/WeekMenuRepository.ts';
import { OpenWeekMenuLoader } from './OpenWeekMenuLoader.ts';
import { slotOf, type SlotInput } from './SlotInput.ts';
import { toSuggestionView, type SuggestionView } from './SuggestionView.ts';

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

  async run(input: SlotInput): Promise<SuggestionView[]> {
    const slot = slotOf(input);
    const { menu, entries, served } = await this.loader.load(input.week);
    const current = menu.mealAt(slot);
    const slotCategory = entries.find(({ meal }) => meal.id.value === current?.value)?.category;

    return new MealSuggester()
      .suggest(entries, slot, slotCategory, menu.mealIds(), served, this.random)
      .map(toSuggestionView);
  }
}
