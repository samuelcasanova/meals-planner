import type { WeekId } from '../../shared-kernel/WeekId.ts';
import type { WeekNeeds } from './WeekNeeds.ts';

export interface WeekNeedsRepository {
  save(needs: WeekNeeds): Promise<void>;
  findByWeek(week: WeekId): Promise<WeekNeeds>;
  findPending(): Promise<WeekNeeds[]>;
}
