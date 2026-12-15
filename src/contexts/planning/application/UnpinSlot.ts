import type { Clock } from '../domain/Clock.ts';
import type { MealCatalog } from '../domain/MealCatalog.ts';
import type { ServedHistory } from '../domain/ServedHistory.ts';
import type { WeekMenuRepository } from '../domain/WeekMenuRepository.ts';
import { ChangeOpenWeekMenu } from './ChangeOpenWeekMenu.ts';
import { slotOf, type SlotInput } from './SlotInput.ts';
import type { WeekMenuView } from './WeekMenuView.ts';

export class UnpinSlot {
  private readonly change: ChangeOpenWeekMenu;

  constructor(menus: WeekMenuRepository, catalog: MealCatalog, clock: Clock, history: ServedHistory) {
    this.change = new ChangeOpenWeekMenu(menus, catalog, clock, history);
  }

  run(input: SlotInput): Promise<WeekMenuView> {
    const slot = slotOf(input);
    return this.change.run(input.week, (menu) => menu.unpin(slot));
  }
}
