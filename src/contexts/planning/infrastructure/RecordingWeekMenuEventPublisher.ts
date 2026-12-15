import type { WeekMenuEvent } from '../domain/WeekMenuEvent.ts';
import type { WeekMenuEventPublisher } from '../domain/WeekMenuEventPublisher.ts';

export class RecordingWeekMenuEventPublisher implements WeekMenuEventPublisher {
  readonly published: WeekMenuEvent[] = [];

  async publish(event: WeekMenuEvent): Promise<void> {
    this.published.push(event);
  }
}
