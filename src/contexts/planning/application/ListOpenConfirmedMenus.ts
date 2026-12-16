import type { Clock } from '../domain/Clock.ts';
import { OpenWeeks } from '../domain/OpenWeeks.ts';
import type { EventSlot } from '../domain/WeekMenuEvent.ts';
import type { WeekMenuRepository } from '../domain/WeekMenuRepository.ts';

export interface ConfirmedMenuView {
  week: string;
  slots: EventSlot[];
}

export class ListOpenConfirmedMenus {
  private readonly menus: WeekMenuRepository;
  private readonly clock: Clock;

  constructor(menus: WeekMenuRepository, clock: Clock) {
    this.menus = menus;
    this.clock = clock;
  }

  async run(): Promise<ConfirmedMenuView[]> {
    const { current, next } = OpenWeeks.at(this.clock);
    const menus = [await this.menus.findByWeek(current), await this.menus.findByWeek(next)];
    return menus.flatMap((menu) =>
      menu?.status === 'confirmed' ? [{ week: menu.week.value, slots: menu.eventSlots() }] : [],
    );
  }
}
