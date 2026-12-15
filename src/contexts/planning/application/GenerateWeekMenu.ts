import { SlotRef } from '../../shared-kernel/SlotRef.ts';
import { WeekId } from '../../shared-kernel/WeekId.ts';
import type { Clock } from '../domain/Clock.ts';
import type { MealCatalog } from '../domain/MealCatalog.ts';
import { MenuGenerator } from '../domain/MenuGenerator.ts';
import { OpenWeeks } from '../domain/OpenWeeks.ts';
import { WeekMenu } from '../domain/WeekMenu.ts';
import type { ServedHistory } from '../domain/ServedHistory.ts';
import type { WeekMenuRepository } from '../domain/WeekMenuRepository.ts';
import { WeekNotNextError } from '../domain/WeekNotNextError.ts';
import { toWeekMenuView, type WeekMenuView } from './WeekMenuView.ts';

export class GenerateWeekMenu {
  private readonly menus: WeekMenuRepository;
  private readonly catalog: MealCatalog;
  private readonly clock: Clock;
  private readonly history: ServedHistory;
  private readonly random: () => number;

  constructor(
    menus: WeekMenuRepository,
    catalog: MealCatalog,
    clock: Clock,
    history: ServedHistory,
    random: () => number,
  ) {
    this.menus = menus;
    this.catalog = catalog;
    this.clock = clock;
    this.history = history;
    this.random = random;
  }

  async run(input: { week: string }): Promise<WeekMenuView> {
    const week = WeekId.from(input.week);
    if (!week.equals(OpenWeeks.at(this.clock).next)) throw new WeekNotNextError(week.value);

    const entries = await this.catalog.all();
    const existing = await this.menus.findByWeek(week);
    const slots = existing?.slotsToGenerate() ?? SlotRef.allOf(week);
    const served = await this.history.lastServedBefore(week);
    const assignment = new MenuGenerator().choose(
      slots,
      entries.map(({ meal }) => meal),
      existing?.pinnedMealIds() ?? new Set(),
      served,
      this.random,
    );
    const menu = existing?.regenerate(assignment) ?? WeekMenu.generate(week, assignment);
    await this.menus.save(menu);
    return toWeekMenuView(menu, entries, served);
  }
}
