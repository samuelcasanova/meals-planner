import type { ListOpenConfirmedMenus } from '../../planning/application/ListOpenConfirmedMenus.ts';
import type { ConfirmedMenu, ConfirmedMenus } from '../domain/ConfirmedMenus.ts';

export class PlanningConfirmedMenus implements ConfirmedMenus {
  private readonly listOpenConfirmedMenus: ListOpenConfirmedMenus;

  constructor(listOpenConfirmedMenus: ListOpenConfirmedMenus) {
    this.listOpenConfirmedMenus = listOpenConfirmedMenus;
  }

  list(): Promise<ConfirmedMenu[]> {
    return this.listOpenConfirmedMenus.run();
  }
}
