import { MenuGenerator } from '../domain/MenuGenerator.ts';
import { NoMealFitsError } from '../domain/NoMealFitsError.ts';
import type { ChangeOpenWeekMenu } from './ChangeOpenWeekMenu.ts';
import { slotOf, type SlotInput } from './SlotInput.ts';
import type { WeekMenuView } from './WeekMenuView.ts';

export class FillSlot {
  private readonly change: ChangeOpenWeekMenu;
  private readonly random: () => number;

  constructor(change: ChangeOpenWeekMenu, random: () => number) {
    this.change = change;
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
