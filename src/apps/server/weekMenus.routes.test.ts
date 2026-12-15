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

  describe('rule warnings', () => {
    it('shows a warning on a slot whose meal was edited in the catalog to break a rule', async () => {
      const paella = (
        await addMeal('Paella', { mealtimes: ['lunch'], weekdays: ['sunday'], season: [], repeatGap: 2 })
      ).json();
      await generate('2026-12-21');
      const sundayLunch = (menu: { slots: { date: string; mealtime: string }[] }) =>
        menu.slots.find((slot) => slot.date === '2026-12-27' && slot.mealtime === 'lunch');

      const before = (await server.inject('/api/week-menus/open')).json().next.menu;
      await server.inject({
        method: 'PUT',
        url: `/api/meals/${paella.id}`,
        payload: {
          name: 'Paella',
          category: 'green',
          ingredientIds: [],
          placement: { mealtimes: ['dinner'], weekdays: ['sunday'], season: [], repeatGap: 2 },
        },
      });
      const after = (await server.inject('/api/week-menus/open')).json().next.menu;

      expect(sundayLunch(before)).toMatchObject({ warnings: [] });
      expect(sundayLunch(after)).toMatchObject({ warnings: ['mealtime'] });
    });
  });

  describe('pinning', () => {
    const pin = (week: string, date: string, mealtime: string, action = 'pin') =>
      server.inject({ method: 'POST', url: `/api/week-menus/${week}/slots/${date}/${mealtime}/${action}` });

    beforeEach(async () => {
      await addMeal('Paella', { mealtimes: ['lunch'], weekdays: ['sunday'], season: [], repeatGap: 2 });
    });

    it('answers 404 week-menu-not-found for a week without a menu', async () => {
      const response = await pin('2026-12-21', '2026-12-21', 'lunch');

      expect(response.statusCode).toBe(404);
      expect(response.json().code).toBe('week-menu-not-found');
    });

    it('pins and unpins a slot holding a meal', async () => {
      await generate('2026-12-21');

      const pinned = await pin('2026-12-21', '2026-12-27', 'lunch');
      const unpinned = await pin('2026-12-21', '2026-12-27', 'lunch', 'unpin');

      expect(pinned.statusCode).toBe(200);
      expect(pinned.json().slots.at(-2)).toMatchObject({ state: 'meal', pinned: true, meal: { name: 'Paella' } });
      expect(unpinned.json().slots.at(-2)).toMatchObject({ pinned: false });
    });

    it('answers 409 slot-has-no-meal for an unfilled slot', async () => {
      await generate('2026-12-21');

      const response = await pin('2026-12-21', '2026-12-21', 'lunch');

      expect(response.statusCode).toBe(409);
      expect(response.json().code).toBe('slot-has-no-meal');
    });

    it('answers 409 week-not-open for a week that is not open', async () => {
      const response = await pin('2026-12-07', '2026-12-07', 'lunch');

      expect(response.statusCode).toBe(409);
      expect(response.json().code).toBe('week-not-open');
    });

    it('answers 404 slot-not-found for a date outside the week', async () => {
      await generate('2026-12-21');

      const response = await pin('2026-12-21', '2026-12-28', 'lunch');

      expect(response.statusCode).toBe(404);
      expect(response.json().code).toBe('slot-not-found');
    });

    it('answers 400 invalid-date for a date that does not exist', async () => {
      const response = await pin('2026-12-21', '2026-13-01', 'lunch');

      expect(response.statusCode).toBe(400);
      expect(response.json().code).toBe('invalid-date');
    });
  });

  describe('emptying and filling', () => {
    const change = (action: string, date: string, mealtime: string, week = '2026-12-21') =>
      server.inject({ method: 'POST', url: `/api/week-menus/${week}/slots/${date}/${mealtime}/${action}` });

    beforeEach(async () => {
      await addMeal('Paella', { mealtimes: ['lunch'], weekdays: ['sunday'], season: [], repeatGap: 2 });
      await generate('2026-12-21');
    });

    it('empties a slot holding a meal and fills it again', async () => {
      const emptied = await change('empty', '2026-12-27', 'lunch');
      const filled = await change('fill', '2026-12-27', 'lunch');

      expect(emptied.statusCode).toBe(200);
      expect(emptied.json().slots.at(-2)).toMatchObject({ state: 'empty', pinned: false, meal: null });
      expect(filled.statusCode).toBe(200);
      expect(filled.json().slots.at(-2)).toMatchObject({ state: 'meal', meal: { name: 'Paella' } });
    });

    it('answers 409 slot-has-meal when filling a slot that holds a meal', async () => {
      const response = await change('fill', '2026-12-27', 'lunch');

      expect(response.statusCode).toBe(409);
      expect(response.json().code).toBe('slot-has-meal');
    });

    it('answers 422 no-meal-fits when no meal allows the slot', async () => {
      const response = await change('fill', '2026-12-25', 'dinner');

      expect(response.statusCode).toBe(422);
      expect(response.json().code).toBe('no-meal-fits');
      const { next } = (await server.inject('/api/week-menus/open')).json();
      expect(
        next.menu.slots.find(
          (slot: { date: string; mealtime: string }) => slot.date === '2026-12-25' && slot.mealtime === 'dinner',
        ).state,
      ).toBe('unfilled');
    });

    it('empties an unfilled slot on purpose', async () => {
      const response = await change('empty', '2026-12-25', 'dinner');

      expect(
        response
          .json()
          .slots.find(
            (slot: { date: string; mealtime: string }) => slot.date === '2026-12-25' && slot.mealtime === 'dinner',
          ).state,
      ).toBe('empty');
    });
  });
});
