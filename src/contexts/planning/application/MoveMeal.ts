import { SlotRef } from '../../shared-kernel/SlotRef.ts';
import type { Mealtime } from '../../shared-kernel/Mealtime.ts';
import type { Clock } from '../domain/Clock.ts';
import type { MealCatalog } from '../domain/MealCatalog.ts';
import type { ServedHistory } from '../domain/ServedHistory.ts';
import type { WeekMenuRepository } from '../domain/WeekMenuRepository.ts';
import { ChangeOpenWeekMenu } from './ChangeOpenWeekMenu.ts';
import { slotOf, type SlotInput } from './SlotInput.ts';
import type { WeekMenuView } from './WeekMenuView.ts';

export interface MoveMealInput extends SlotInput {
  to: { date: string; mealtime: Mealtime };
}

export class MoveMeal {
  private readonly change: ChangeOpenWeekMenu;

  constructor(menus: WeekMenuRepository, catalog: MealCatalog, clock: Clock, history: ServedHistory) {
    this.change = new ChangeOpenWeekMenu(menus, catalog, clock, history);
  }

  run(input: MoveMealInput): Promise<WeekMenuView> {
    const from = slotOf(input);
    const to = SlotRef.from(input.to.date, input.to.mealtime);
    return this.change.run(input.week, (menu) => menu.move(from, to));
  }
}
