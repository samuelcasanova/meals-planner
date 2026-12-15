import type { ChangeOpenWeekMenu } from './ChangeOpenWeekMenu.ts';
import type { WeekMenuView } from './WeekMenuView.ts';

export class ConfirmWeekMenu {
  private readonly change: ChangeOpenWeekMenu;

  constructor(change: ChangeOpenWeekMenu) {
    this.change = change;
  }

  run(input: { week: string }): Promise<WeekMenuView> {
    return this.change.run(input.week, (menu) => menu.confirm());
  }
}
