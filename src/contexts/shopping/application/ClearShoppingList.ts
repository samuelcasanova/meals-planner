import type { WeekNeedsRepository } from '../domain/WeekNeedsRepository.ts';

export class ClearShoppingList {
  private readonly needs: WeekNeedsRepository;

  constructor(needs: WeekNeedsRepository) {
    this.needs = needs;
  }

  async run(): Promise<void> {
    for (const week of await this.needs.findPending()) await this.needs.save(week.clear());
  }
}
