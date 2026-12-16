import type { WeekId } from '../../shared-kernel/WeekId.ts';
import { WeekNeeds } from '../domain/WeekNeeds.ts';
import type { WeekNeedsRepository } from '../domain/WeekNeedsRepository.ts';

export class InMemoryWeekNeedsRepository implements WeekNeedsRepository {
  private readonly needs = new Map<string, WeekNeeds>();

  async save(needs: WeekNeeds): Promise<void> {
    this.needs.set(needs.week.value, needs);
  }

  async findByWeek(week: WeekId): Promise<WeekNeeds> {
    return this.needs.get(week.value) ?? WeekNeeds.from({ week: week.value, meals: [] });
  }

  async findPending(): Promise<WeekNeeds[]> {
    return [...this.needs.values()].filter((needs) => needs.pendingMeals().length > 0);
  }
}
