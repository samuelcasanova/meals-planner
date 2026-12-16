import type { ConfirmedMenus } from '../domain/ConfirmedMenus.ts';
import type { ReconcileWeekNeeds } from './ReconcileWeekNeeds.ts';

export class RecoverMissedChanges {
  private readonly confirmedMenus: ConfirmedMenus;
  private readonly reconcileWeekNeeds: ReconcileWeekNeeds;

  constructor(confirmedMenus: ConfirmedMenus, reconcileWeekNeeds: ReconcileWeekNeeds) {
    this.confirmedMenus = confirmedMenus;
    this.reconcileWeekNeeds = reconcileWeekNeeds;
  }

  async run(): Promise<void> {
    for (const menu of await this.confirmedMenus.list()) await this.reconcileWeekNeeds.run(menu);
  }
}
