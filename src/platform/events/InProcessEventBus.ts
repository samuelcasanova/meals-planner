type Handler<Event> = (event: Event) => Promise<void> | void;

export class InProcessEventBus<Event> {
  private readonly handlers: Handler<Event>[] = [];
  private readonly reportFailure: (error: unknown, event: Event) => void;

  constructor(reportFailure: (error: unknown, event: Event) => void) {
    this.reportFailure = reportFailure;
  }

  subscribe(handler: Handler<Event>): void {
    this.handlers.push(handler);
  }

  async publish(event: Event): Promise<void> {
    for (const handler of this.handlers) {
      try {
        await handler(event);
      } catch (error) {
        this.reportFailure(error, event);
      }
    }
  }
}
