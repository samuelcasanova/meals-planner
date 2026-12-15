import { describe, expect, it } from 'vitest';
import { InProcessEventBus } from './InProcessEventBus.ts';

describe('InProcessEventBus', () => {
  it('Handlers awaited before publish returns', async () => {
    const bus = new InProcessEventBus<string>(() => {});
    const handled: string[] = [];
    bus.subscribe(async (event) => {
      await new Promise((resolve) => setTimeout(resolve, 5));
      handled.push(event);
    });

    await bus.publish('confirmed');

    expect(handled).toEqual(['confirmed']);
  });

  it('gives every handler every event, in the order they subscribed', async () => {
    const bus = new InProcessEventBus<string>(() => {});
    const calls: string[] = [];
    bus.subscribe(async (event) => void calls.push(`first ${event}`));
    bus.subscribe(async (event) => void calls.push(`second ${event}`));

    await bus.publish('a');
    await bus.publish('b');

    expect(calls).toEqual(['first a', 'second a', 'first b', 'second b']);
  });

  it('Failing handler reported without stopping the others', async () => {
    const failure = new Error('shopping is down');
    const reported: [unknown, string][] = [];
    const bus = new InProcessEventBus<string>((error, event) => reported.push([error, event]));
    const reached: string[] = [];
    bus.subscribe(async () => {
      throw failure;
    });
    bus.subscribe(async (event) => void reached.push(event));

    await expect(bus.publish('confirmed')).resolves.toBeUndefined();

    expect(reported).toEqual([[failure, 'confirmed']]);
    expect(reached).toEqual(['confirmed']);
  });

  it('reports a handler that throws before returning a promise', async () => {
    const reported: unknown[] = [];
    const bus = new InProcessEventBus<string>((error) => reported.push(error));
    bus.subscribe(() => {
      throw new Error('sync');
    });

    await bus.publish('confirmed');

    expect(reported).toHaveLength(1);
  });

  it('publishes to nobody without handlers', async () => {
    await expect(new InProcessEventBus<string>(() => {}).publish('confirmed')).resolves.toBeUndefined();
  });
});
