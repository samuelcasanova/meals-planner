import { WeekId } from '../../shared-kernel/WeekId.ts';
import type { Clock } from './Clock.ts';

export class OpenWeeks {
  readonly current: WeekId;
  readonly next: WeekId;

  private constructor(current: WeekId) {
    this.current = current;
    this.next = current.next();
  }

  static at(clock: Clock): OpenWeeks {
    return new OpenWeeks(WeekId.containing(clock.today()));
  }

  isOpen(week: WeekId): boolean {
    return week.equals(this.current) || week.equals(this.next);
  }
}
