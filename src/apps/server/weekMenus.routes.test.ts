import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { buildTestServer } from './buildTestServer.ts';

describe('/api/week-menus', () => {
  let server: ReturnType<typeof buildTestServer>['server'];

  beforeEach(() => {
    server = buildTestServer({ clock: { today: () => '2026-12-20' } }).server;
  });

  afterEach(() => server.close());

  const addMeal = (name: string, placement?: object) =>
    server.inject({ method: 'POST', url: '/api/meals', payload: { name, category: 'green', placement } });
  const generate = (week: string) => server.inject({ method: 'POST', url: `/api/week-menus/${week}/generate` });

  it('has no menus before the first generation', async () => {
    const response = await server.inject('/api/week-menus/open');

    expect(response.json()).toEqual({
      current: { week: '2026-12-14', menu: null },
      next: { week: '2026-12-21', menu: null },
    });
  });

  it('generates a draft for the next week and shows it among the open weeks', async () => {
    for (let index = 0; index < 20; index++) await addMeal(`Plato ${index}`);

    const response = await generate('2026-12-21');

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ week: '2026-12-21', status: 'draft' });
    expect(response.json().slots).toHaveLength(14);
    expect((await server.inject('/api/week-menus/open')).json().next.menu).toEqual(response.json());
  });

  it('rejects generating the current week', async () => {
    const response = await generate('2026-12-14');

    expect(response.statusCode).toBe(409);
    expect(response.json().code).toBe('week-not-next');
  });

  it('rejects a week that is not a Monday', async () => {
    const response = await generate('2026-12-22');

    expect(response.statusCode).toBe(400);
    expect(response.json().code).toBe('invalid-week');
  });

  it('answers 200 with an unfilled slot when no meal fits it', async () => {
    await addMeal('Paella', { mealtimes: ['lunch'], weekdays: ['sunday'], season: [], repeatGap: 2 });

    const response = await generate('2026-12-21');

    expect(response.statusCode).toBe(200);
    const slots: { state: string }[] = response.json().slots;
    expect(slots.filter(({ state }) => state === 'unfilled')).toHaveLength(13);
    expect(slots.at(-2)).toMatchObject({ date: '2026-12-27', mealtime: 'lunch', state: 'meal' });
  });
});
