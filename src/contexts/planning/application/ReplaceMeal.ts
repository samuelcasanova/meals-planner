import { MealId } from '../../shared-kernel/MealId.ts';
import type { Clock } from '../domain/Clock.ts';
import { MealInactiveError } from '../domain/MealInactiveError.ts';
import type { MealCatalog } from '../domain/MealCatalog.ts';
import { MealNotFoundError } from '../domain/MealNotFoundError.ts';
import type { ServedHistory } from '../domain/ServedHistory.ts';
import type { WeekMenuRepository } from '../domain/WeekMenuRepository.ts';
import { ChangeOpenWeekMenu } from './ChangeOpenWeekMenu.ts';
import { slotOf, type SlotInput } from './SlotInput.ts';
import type { WeekMenuView } from './WeekMenuView.ts';

export interface ReplaceMealInput extends SlotInput {
  mealId: string;
}

export class ReplaceMeal {
  private readonly change: ChangeOpenWeekMenu;

  constructor(menus: WeekMenuRepository, catalog: MealCatalog, clock: Clock, history: ServedHistory) {
    this.change = new ChangeOpenWeekMenu(menus, catalog, clock, history);
  }

  run(input: ReplaceMealInput): Promise<WeekMenuView> {
    const slot = slotOf(input);
    return this.change.run(input.week, (menu, entries) => {
      const replacement = entries.find(({ meal }) => meal.id.value === input.mealId);
      if (replacement === undefined) throw new MealNotFoundError(input.mealId);
      if (!replacement.meal.active) throw new MealInactiveError(input.mealId);
      return menu.replace(slot, MealId.from(input.mealId));
    });
  }
}
