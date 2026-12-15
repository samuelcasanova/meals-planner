import type { WeekId } from '../../shared-kernel/WeekId.ts';

export interface ServedHistory {
  lastServedBefore(week: WeekId): Promise<ReadonlyMap<string, WeekId>>;
}
