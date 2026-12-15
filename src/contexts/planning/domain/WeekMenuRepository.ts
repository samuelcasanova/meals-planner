import type { WeekId } from '../../shared-kernel/WeekId.ts';
import type { WeekMenu } from './WeekMenu.ts';

export interface WeekMenuRepository {
  save(menu: WeekMenu): Promise<void>;
  findByWeek(week: WeekId): Promise<WeekMenu | undefined>;
}
