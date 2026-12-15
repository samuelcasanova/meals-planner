import type { Clock } from '../domain/Clock.ts';
import type { MealCatalog } from '../domain/MealCatalog.ts';
import { MenuGenerator } from '../domain/MenuGenerator.ts';
import { NoMealFitsError } from '../domain/NoMealFitsError.ts';
import type { ServedHistory } from '../domain/ServedHistory.ts';
import type { WeekMenuRepository } from '../domain/WeekMenuRepository.ts';
import { ChangeOpenWeekMenu } from './ChangeOpenWeekMenu.ts';
import { slotOf, type SlotInput } from './SlotInput.ts';
import type { WeekMenuView } from './WeekMenuView.ts';

export class FillSlot {
  private readonly change: ChangeOpenWeekMenu;
  private readonly random: () => number;

  constructor(
    menus: WeekMenuRepository,
    catalog: MealCatalog,
    clock: Clock,
    history: ServedHistory,
    random: () => number,
  ) {
    this.change = new ChangeOpenWeekMenu(menus, catalog, clock, history);
    this.random = random;
  }

  run(input: SlotInput): Promise<WeekMenuView> {
    const slot = slotOf(input);
    return this.change.run(input.week, async (menu, entries, served) => {
      menu.ensureCanFill(slot);
      const chosen = new MenuGenerator().choose(
        [slot],
        entries.map(({ meal }) => meal),
        menu.mealIds(),
        served,
        this.random,
      );
      const mealId = chosen.get(slot.key);
      if (mealId === undefined) throw new NoMealFitsError(slot.key);
      return menu.fill(slot, mealId);
    });
  }
}
