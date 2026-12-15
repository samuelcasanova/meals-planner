import type { WeekId } from '../../shared-kernel/WeekId.ts';
import type { ServedHistory } from '../domain/ServedHistory.ts';

export class NoServedHistory implements ServedHistory {
  async lastServedBefore(_week: WeekId): Promise<ReadonlyMap<string, WeekId>> {
    return new Map();
  }
}
