import type { WeekMenuEvent } from './WeekMenuEvent.ts';

export interface WeekMenuEventPublisher {
  publish(event: WeekMenuEvent): Promise<void>;
}
