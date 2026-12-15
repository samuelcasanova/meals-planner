import type { ChangeOpenWeekMenu } from './ChangeOpenWeekMenu.ts';
import { slotOf, type SlotInput } from './SlotInput.ts';
import type { WeekMenuView } from './WeekMenuView.ts';

export class EmptySlot {
  private readonly change: ChangeOpenWeekMenu;

  constructor(change: ChangeOpenWeekMenu) {
    this.change = change;
  }

  run(input: SlotInput): Promise<WeekMenuView> {
    const slot = slotOf(input);
    return this.change.run(input.week, (menu) => menu.empty(slot));
  }
}
