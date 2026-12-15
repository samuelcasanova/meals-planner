import { SlotRef } from '../../shared-kernel/SlotRef.ts';
import type { Mealtime } from '../../shared-kernel/Mealtime.ts';
import type { ChangeOpenWeekMenu } from './ChangeOpenWeekMenu.ts';
import { slotOf, type SlotInput } from './SlotInput.ts';
import type { WeekMenuView } from './WeekMenuView.ts';

export interface MoveMealInput extends SlotInput {
  to: { date: string; mealtime: Mealtime };
}

export class MoveMeal {
  private readonly change: ChangeOpenWeekMenu;

  constructor(change: ChangeOpenWeekMenu) {
    this.change = change;
  }

  run(input: MoveMealInput): Promise<WeekMenuView> {
    const from = slotOf(input);
    const to = SlotRef.from(input.to.date, input.to.mealtime);
    return this.change.run(input.week, (menu) => menu.move(from, to));
  }
}
