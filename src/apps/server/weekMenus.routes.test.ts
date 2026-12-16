import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { WeekMenuEvent } from '../../contexts/planning/domain/WeekMenuEvent.ts';
import { buildTestServer } from './buildTestServer.ts';

describe('/api/week-menus', () => {
  let server: ReturnType<typeof buildTestServer>['server'];
  let today: string;
  let events: WeekMenuEvent[];

  beforeEach(() => {
    today = '2026-12-20';
    events = [];
    server = buildTestServer({
      clock: { today: () => today },
      eventHandlers: [(event) => void events.push(event)],
    }).server;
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
    await addMeal('Paella', { mealtimes: ['lunch'], weekdays: ['sunday'], season: [], repeatGap: 2, fixed: false });

    const response = await generate('2026-12-21');

    expect(response.statusCode).toBe(200);
    const slots: { state: string }[] = response.json().slots;
    expect(slots.filter(({ state }) => state === 'unfilled')).toHaveLength(13);
    expect(slots.at(-2)).toMatchObject({ date: '2026-12-27', mealtime: 'lunch', state: 'meal' });
  });

  it('puts a meal fixed through the catalog in its slot, with no rule warnings', async () => {
    for (let index = 0; index < 20; index++) await addMeal(`Plato ${index}`);
    await addMeal('Pizza', { mealtimes: ['dinner'], weekdays: ['sunday'], season: [], repeatGap: 2, fixed: true });

    const slots: { date: string; mealtime: string }[] = (await generate('2026-12-21')).json().slots;

    expect(slots.find((slot) => slot.date === '2026-12-27' && slot.mealtime === 'dinner')).toMatchObject({
      meal: { name: 'Pizza' },
      warnings: [],
    });
  });

  describe('rule warnings', () => {
    it('shows a warning on a slot whose meal was edited in the catalog to break a rule', async () => {
      const paella = (
        await addMeal('Paella', { mealtimes: ['lunch'], weekdays: ['sunday'], season: [], repeatGap: 2, fixed: false })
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
          placement: { mealtimes: ['dinner'], weekdays: ['sunday'], season: [], repeatGap: 2, fixed: false },
        },
      });
      const after = (await server.inject('/api/week-menus/open')).json().next.menu;

      expect(sundayLunch(before)).toMatchObject({ warnings: [] });
      expect(sundayLunch(after)).toMatchObject({ warnings: ['mealtime'] });
    });
  });

  describe('replacing', () => {
    const slotUrl = (action: string, date = '2026-12-21', mealtime = 'lunch', week = '2026-12-21') =>
      `/api/week-menus/${week}/slots/${date}/${mealtime}/${action}`;
    const replace = (mealId: string, date?: string, mealtime?: string, week?: string) =>
      server.inject({ method: 'POST', url: slotUrl('replace', date, mealtime, week), payload: { mealId } });
    const suggestions = (date?: string, mealtime?: string) =>
      server.inject({ method: 'GET', url: slotUrl('suggestions', date, mealtime) });
    const mealNamed = async (name: string, placement?: object) => (await addMeal(name, placement)).json();
    const slotOf = (menu: { slots: { date: string; mealtime: string }[] }, date: string, mealtime: string) =>
      menu.slots.find((slot) => slot.date === date && slot.mealtime === mealtime);

    it('replaces the meal of a slot and shows the warnings of the new one', async () => {
      await generate('2026-12-21');
      const cocido = await mealNamed('Cocido', {
        mealtimes: ['lunch'],
        weekdays: ['tuesday'],
        season: [],
        repeatGap: 2,
        fixed: false,
      });

      const response = await replace(cocido.id, '2026-12-21', 'dinner');

      expect(response.statusCode).toBe(200);
      expect(slotOf(response.json(), '2026-12-21', 'dinner')).toMatchObject({
        state: 'meal',
        meal: { name: 'Cocido' },
        warnings: ['mealtime', 'weekday'],
      });
    });

    it('answers 409 meal-already-in-week for a meal in another slot', async () => {
      await mealNamed('Paella', { mealtimes: ['lunch'], weekdays: ['sunday'], season: [], repeatGap: 2, fixed: false });
      const menu = (await generate('2026-12-21')).json();
      const paella = slotOf(menu, '2026-12-27', 'lunch') as unknown as { meal: { id: string } };

      const response = await replace(paella.meal.id, '2026-12-21', 'lunch');

      expect(response.statusCode).toBe(409);
      expect(response.json().code).toBe('meal-already-in-week');
    });

    it('answers 409 meal-already-in-week for the meal the slot already holds', async () => {
      await mealNamed('Paella', { mealtimes: ['lunch'], weekdays: ['sunday'], season: [], repeatGap: 2, fixed: false });
      const menu = (await generate('2026-12-21')).json();
      const paella = slotOf(menu, '2026-12-27', 'lunch') as unknown as { meal: { id: string } };

      const response = await replace(paella.meal.id, '2026-12-27', 'lunch');

      expect(response.statusCode).toBe(409);
      expect(response.json().code).toBe('meal-already-in-week');
    });

    it('answers 409 meal-inactive for a deactivated meal', async () => {
      const fabada = await mealNamed('Fabada');
      await server.inject({ method: 'POST', url: `/api/meals/${fabada.id}/deactivate` });
      await generate('2026-12-21');

      const response = await replace(fabada.id);

      expect(response.statusCode).toBe(409);
      expect(response.json().code).toBe('meal-inactive');
    });

    it('answers 404 meal-not-found for a meal the catalog does not have', async () => {
      await generate('2026-12-21');

      const response = await replace('8b0f2c9e-6c52-4f49-9d6f-1a2b3c4d5e6f');

      expect(response.statusCode).toBe(404);
      expect(response.json().code).toBe('meal-not-found');
    });

    it('answers 409 week-not-open and 404 week-menu-not-found like the other slot changes', async () => {
      expect((await replace('x', '2026-12-07', 'lunch', '2026-12-07')).json().code).toBe('week-not-open');
      expect((await replace('x')).json().code).toBe('week-menu-not-found');
    });

    it('suggests meals that are not in the week, with their reasons', async () => {
      await mealNamed('Paella', { mealtimes: ['lunch'], weekdays: ['sunday'], season: [], repeatGap: 2, fixed: false });
      await generate('2026-12-21');
      const tortilla = await mealNamed('Tortilla');

      const response = await suggestions('2026-12-21', 'dinner');

      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual([
        {
          meal: { id: tortilla.id, name: 'Tortilla', category: 'green' },
          sameCategory: false,
          weeksSinceServed: null,
          warnings: [],
        },
      ]);
    });

    it('searches the replacements by name, each with its warnings', async () => {
      await generate('2026-12-21');
      const paella = await mealNamed('Paella', {
        mealtimes: ['lunch'],
        weekdays: ['sunday'],
        season: [],
        repeatGap: 2,
        fixed: false,
      });
      await mealNamed('Tortilla');

      const response = await server.inject({
        method: 'GET',
        url: `${slotUrl('replacements', '2026-12-21', 'dinner')}?search=PAELLA`,
      });

      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual([
        {
          meal: { id: paella.id, name: 'Paella', category: 'green' },
          sameCategory: false,
          weeksSinceServed: null,
          warnings: ['mealtime', 'weekday'],
        },
      ]);
    });

    it('lists every replacement alphabetically when the search is left out', async () => {
      await generate('2026-12-21');
      await mealNamed('Tortilla');
      await mealNamed('Judías');

      const response = await server.inject({ method: 'GET', url: slotUrl('replacements') });

      expect(response.json().map((found: { meal: { name: string } }) => found.meal.name)).toEqual([
        'Judías',
        'Tortilla',
      ]);
    });

    it('answers 404 week-menu-not-found when searching in a week without a menu', async () => {
      const response = await server.inject({ method: 'GET', url: `${slotUrl('replacements')}?search=a` });

      expect(response.statusCode).toBe(404);
      expect(response.json().code).toBe('week-menu-not-found');
    });

    it('answers 404 slot-not-found when suggesting for a date outside the week', async () => {
      await generate('2026-12-21');

      const response = await suggestions('2026-12-28', 'lunch');

      expect(response.statusCode).toBe(404);
      expect(response.json().code).toBe('slot-not-found');
    });
  });

  describe('moving', () => {
    const slotUrl = (action: string, date = '2026-12-27', mealtime = 'lunch', week = '2026-12-21') =>
      `/api/week-menus/${week}/slots/${date}/${mealtime}/${action}`;
    const move = (to: { date: string; mealtime: string }, date?: string, mealtime?: string, week?: string) =>
      server.inject({ method: 'POST', url: slotUrl('move', date, mealtime, week), payload: { to } });
    const slotOf = (menu: { slots: { date: string; mealtime: string }[] }, date: string, mealtime: string) =>
      menu.slots.find((slot) => slot.date === date && slot.mealtime === mealtime);
    const paellaOnSundayLunch = { mealtimes: ['lunch'], weekdays: ['sunday'], season: [], repeatGap: 2, fixed: false };
    const tortillaOnMondayDinner = {
      mealtimes: ['dinner'],
      weekdays: ['monday'],
      season: [],
      repeatGap: 2,
      fixed: false,
    };

    beforeEach(async () => {
      await addMeal('Paella', paellaOnSundayLunch);
      await addMeal('Tortilla', tortillaOnMondayDinner);
      await generate('2026-12-21');
    });

    it('swaps two meals, shows their warnings and saves the menu', async () => {
      const response = await move({ date: '2026-12-21', mealtime: 'dinner' });

      expect(response.statusCode).toBe(200);
      expect(slotOf(response.json(), '2026-12-21', 'dinner')).toMatchObject({
        meal: { name: 'Paella' },
        warnings: ['mealtime', 'weekday'],
      });
      expect(slotOf(response.json(), '2026-12-27', 'lunch')).toMatchObject({
        meal: { name: 'Tortilla' },
        warnings: ['mealtime', 'weekday'],
      });
      expect((await server.inject('/api/week-menus/open')).json().next.menu).toEqual(response.json());
    });

    it('leaves an unfilled slot where the meal was moved from', async () => {
      const response = await move({ date: '2026-12-22', mealtime: 'lunch' });

      expect(slotOf(response.json(), '2026-12-22', 'lunch')).toMatchObject({ meal: { name: 'Paella' } });
      expect(slotOf(response.json(), '2026-12-27', 'lunch')).toMatchObject({ state: 'unfilled', meal: null });
    });

    it('answers 409 slot-has-no-meal when the slot has no meal', async () => {
      const response = await move({ date: '2026-12-21', mealtime: 'dinner' }, '2026-12-22', 'lunch');

      expect(response.statusCode).toBe(409);
      expect(response.json().code).toBe('slot-has-no-meal');
    });

    it('answers 409 move-to-same-slot when the destination is the slot itself', async () => {
      const response = await move({ date: '2026-12-27', mealtime: 'lunch' });

      expect(response.statusCode).toBe(409);
      expect(response.json().code).toBe('move-to-same-slot');
    });

    it('answers 404 slot-not-found for a destination outside the week', async () => {
      const response = await move({ date: '2026-12-28', mealtime: 'lunch' });

      expect(response.statusCode).toBe(404);
      expect(response.json().code).toBe('slot-not-found');
    });

    it('answers 400 invalid-date for a destination date that does not exist', async () => {
      const response = await move({ date: '2026-13-01', mealtime: 'lunch' });

      expect(response.statusCode).toBe(400);
      expect(response.json().code).toBe('invalid-date');
    });

    it('answers 409 week-not-open for a week that is not open', async () => {
      const response = await move({ date: '2026-12-08', mealtime: 'lunch' }, '2026-12-07', 'lunch', '2026-12-07');

      expect(response.statusCode).toBe(409);
      expect(response.json().code).toBe('week-not-open');
    });

    it('lists the other 13 slots with the warnings each move would cause', async () => {
      const response = await server.inject({ method: 'GET', url: slotUrl('destinations') });

      expect(response.statusCode).toBe(200);
      const destinations: { date: string; mealtime: string }[] = response.json();
      expect(destinations).toHaveLength(13);
      expect(slotOf({ slots: destinations }, '2026-12-27', 'lunch')).toBeUndefined();
      expect(slotOf({ slots: destinations }, '2026-12-21', 'dinner')).toMatchObject({
        state: 'meal',
        meal: { name: 'Tortilla' },
        movedWarnings: ['mealtime', 'weekday'],
        swappedWarnings: ['mealtime', 'weekday'],
      });
      expect(slotOf({ slots: destinations }, '2026-12-22', 'lunch')).toMatchObject({
        state: 'unfilled',
        meal: null,
        swappedWarnings: [],
      });
    });

    it('answers 409 slot-has-no-meal when listing destinations of a slot without a meal', async () => {
      const response = await server.inject({ method: 'GET', url: slotUrl('destinations', '2026-12-22', 'lunch') });

      expect(response.statusCode).toBe(409);
      expect(response.json().code).toBe('slot-has-no-meal');
    });
  });

  describe('pinning', () => {
    const pin = (week: string, date: string, mealtime: string, action = 'pin') =>
      server.inject({ method: 'POST', url: `/api/week-menus/${week}/slots/${date}/${mealtime}/${action}` });

    beforeEach(async () => {
      await addMeal('Paella', { mealtimes: ['lunch'], weekdays: ['sunday'], season: [], repeatGap: 2, fixed: false });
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
      await addMeal('Paella', { mealtimes: ['lunch'], weekdays: ['sunday'], season: [], repeatGap: 2, fixed: false });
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

  describe('confirming', () => {
    const confirm = (week: string) => server.inject({ method: 'POST', url: `/api/week-menus/${week}/confirm` });

    it('confirms the draft of the next week and shows it among the open weeks', async () => {
      for (let index = 0; index < 20; index++) await addMeal(`Plato ${index}`);
      const draft = (await generate('2026-12-21')).json();

      const response = await confirm('2026-12-21');

      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual({ ...draft, status: 'confirmed' });
      expect((await server.inject('/api/week-menus/open')).json().next.menu).toEqual(response.json());
    });

    it('confirms the draft of the current week', async () => {
      await generate('2026-12-21');
      today = '2026-12-23';

      const response = await confirm('2026-12-21');

      expect(response.statusCode).toBe(200);
      expect((await server.inject('/api/week-menus/open')).json().current.menu.status).toBe('confirmed');
    });

    it('answers 409 menu-already-confirmed when confirming twice', async () => {
      await generate('2026-12-21');
      await confirm('2026-12-21');

      const response = await confirm('2026-12-21');

      expect(response.statusCode).toBe(409);
      expect(response.json().code).toBe('menu-already-confirmed');
    });

    it('answers 409 menu-already-confirmed when generating a confirmed menu again', async () => {
      await generate('2026-12-21');
      const confirmed = (await confirm('2026-12-21')).json();

      const response = await generate('2026-12-21');

      expect(response.statusCode).toBe(409);
      expect(response.json().code).toBe('menu-already-confirmed');
      expect((await server.inject('/api/week-menus/open')).json().next.menu).toEqual(confirmed);
    });

    it('answers 404 week-menu-not-found before the first generation', async () => {
      const response = await confirm('2026-12-21');

      expect(response.statusCode).toBe(404);
      expect(response.json().code).toBe('week-menu-not-found');
    });

    it('answers 409 week-not-open for a past week', async () => {
      const response = await confirm('2026-12-07');

      expect(response.statusCode).toBe(409);
      expect(response.json().code).toBe('week-not-open');
    });

    it('keeps accepting slot changes after confirming', async () => {
      await addMeal('Paella');
      await generate('2026-12-21');
      await confirm('2026-12-21');

      const response = await server.inject({
        method: 'POST',
        url: '/api/week-menus/2026-12-21/slots/2026-12-21/lunch/empty',
      });

      expect(response.statusCode).toBe(200);
      expect(response.json()).toMatchObject({ status: 'confirmed' });
    });
  });

  it('warns about the repeat gap in the next week once the current week is confirmed', async () => {
    const everywhere = {
      mealtimes: ['lunch', 'dinner'],
      weekdays: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'],
      season: [],
      repeatGap: 2,
      fixed: false,
    };
    const lentejas = (await addMeal('Lentejas', everywhere)).json();
    await generate('2026-12-21');
    today = '2026-12-23';
    await server.inject({ method: 'POST', url: '/api/week-menus/2026-12-21/confirm' });

    const next = (await generate('2026-12-28')).json();
    const replaced = await server.inject({
      method: 'POST',
      url: '/api/week-menus/2026-12-28/slots/2026-12-28/lunch/replace',
      payload: { mealId: lentejas.id },
    });

    expect(next.slots.filter((slot: { meal: unknown }) => slot.meal !== null)).toEqual([]);
    expect(replaced.json().slots[0]).toMatchObject({ meal: { name: 'Lentejas' }, warnings: ['repeat-gap'] });
  });

  describe('events', () => {
    const emptyMondayLunch = () =>
      server.inject({ method: 'POST', url: '/api/week-menus/2026-12-21/slots/2026-12-21/lunch/empty' });

    beforeEach(async () => {
      for (let index = 0; index < 20; index++) await addMeal(`Plato ${index}`);
      await generate('2026-12-21');
    });

    it('A subscriber receives both events', async () => {
      await server.inject({ method: 'POST', url: '/api/week-menus/2026-12-21/confirm' });
      await emptyMondayLunch();

      expect(events.map(({ type, week }) => [type, week])).toEqual([
        ['MenuConfirmed', '2026-12-21'],
        ['ConfirmedMenuChanged', '2026-12-21'],
      ]);
      expect(events.every(({ slots }) => slots.length === 14)).toBe(true);
    });

    it('publishes nothing for a draft', async () => {
      await emptyMondayLunch();

      expect(events).toEqual([]);
    });

    it('logs a failing subscriber, reaches the others and still answers 200', async () => {
      const failure = new Error('shopping is down');
      const reached: string[] = [];
      await server.close();
      server = buildTestServer({
        clock: { today: () => today },
        eventHandlers: [() => Promise.reject(failure), ({ type }) => void reached.push(type)],
      }).server;
      const logged = vi.spyOn(server.log, 'error');
      await generate('2026-12-21');

      const response = await server.inject({ method: 'POST', url: '/api/week-menus/2026-12-21/confirm' });

      expect(response.statusCode).toBe(200);
      expect(reached).toEqual(['MenuConfirmed']);
      expect(logged).toHaveBeenCalledWith(
        { err: failure, event: 'MenuConfirmed', week: '2026-12-21' },
        expect.any(String),
      );
    });
  });
});
