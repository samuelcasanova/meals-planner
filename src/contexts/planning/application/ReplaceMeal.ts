import { MealId } from '../../shared-kernel/MealId.ts';
import { MealInactiveError } from '../domain/MealInactiveError.ts';
import { MealNotFoundError } from '../domain/MealNotFoundError.ts';
import type { ChangeOpenWeekMenu } from './ChangeOpenWeekMenu.ts';
import { slotOf, type SlotInput } from './SlotInput.ts';
import type { WeekMenuView } from './WeekMenuView.ts';

export interface ReplaceMealInput extends SlotInput {
  mealId: string;
}

export class ReplaceMeal {
  private readonly change: ChangeOpenWeekMenu;

  constructor(change: ChangeOpenWeekMenu) {
    this.change = change;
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
