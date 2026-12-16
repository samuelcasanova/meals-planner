import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { buildTestServer } from './buildTestServer.ts';

const defaultPlacement = {
  mealtimes: ['lunch', 'dinner'],
  weekdays: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'],
  season: [],
  repeatGap: 2,
  fixed: false,
};

const dinnerOnFridays = { mealtimes: ['dinner'], weekdays: ['friday'], season: [1, 2], repeatGap: 8, fixed: false };
const fixedOnSundays = { mealtimes: ['dinner'], weekdays: ['sunday'], season: [], repeatGap: 1, fixed: true };

describe('/api/meals', () => {
  let server: ReturnType<typeof buildTestServer>['server'];
  let today: string;

  beforeEach(() => {
    today = '2026-12-20';
    server = buildTestServer({ clock: { today: () => today } }).server;
  });

  afterEach(() => server.close());

  const add = (payload: object) => server.inject({ method: 'POST', url: '/api/meals', payload });
  const list = async () => (await server.inject('/api/meals')).json();

  it('adds a meal with the default placement and lists it', async () => {
    const response = await add({ name: '  Lentejas ', category: 'green' });

    expect(response.statusCode).toBe(201);
    expect(response.json()).toEqual({
      id: expect.any(String),
      name: 'Lentejas',
      category: 'green',
      ingredients: [],
      placement: defaultPlacement,
      active: true,
    });
    expect(await list()).toEqual([response.json()]);
  });

  it('adds a meal with the placement given', async () => {
    const response = await add({ name: 'Pizza', category: 'red', placement: dinnerOnFridays });

    expect(response.statusCode).toBe(201);
    expect(response.json().placement).toEqual(dinnerOnFridays);
  });

  it.each([
    [{ name: '  ', category: 'green' }, 400, 'meal-name-required'],
    [{ name: 'Paella', category: 'yellow' }, 400, 'invalid-category'],
    [{ name: 'Paella', category: 'red', placement: { ...dinnerOnFridays, mealtimes: [] } }, 400, 'mealtime-required'],
    [{ name: 'Paella', category: 'red', placement: { ...dinnerOnFridays, weekdays: [] } }, 400, 'weekday-required'],
    [{ name: 'Paella', category: 'red', placement: { ...dinnerOnFridays, season: [13] } }, 400, 'invalid-placement'],
    [{ name: 'Paella', category: 'red', ingredientIds: [crypto.randomUUID()] }, 400, 'ingredient-not-found'],
  ])('rejects %o', async (payload, status, code) => {
    const response = await add(payload);

    expect(response.statusCode).toBe(status);
    expect(response.json()).toEqual({ code, message: expect.any(String) });
    expect(await list()).toEqual([]);
  });

  it('adds a fixed meal and lists it as fixed', async () => {
    const response = await add({ name: 'Pizza', category: 'red', placement: { ...fixedOnSundays, repeatGap: 4 } });

    expect(response.statusCode).toBe(201);
    expect(response.json().placement).toEqual(fixedOnSundays);
    expect(await list()).toEqual([response.json()]);
  });

  it('answers 400 to a fixed meal with more than one slot', async () => {
    const placement = { ...fixedOnSundays, weekdays: ['friday', 'sunday'] };

    const response = await add({ name: 'Pizza', category: 'red', placement });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({ code: 'fixed-meal-needs-one-slot', message: expect.any(String) });
    expect(await list()).toEqual([]);
  });

  it.each(['adding', 'editing'])('answers 409 when %s a fixed meal into a taken slot', async (way) => {
    await add({ name: 'Embutidos', category: 'red', placement: fixedOnSundays });
    const pizza = { name: 'Pizza', category: 'red', ingredientIds: [], placement: fixedOnSundays };

    const response =
      way === 'adding'
        ? await add(pizza)
        : await edit((await add({ name: 'Pizza', category: 'red' })).json().id, pizza);

    expect(response.statusCode).toBe(409);
    expect(response.json()).toEqual({ code: 'fixed-slot-taken', message: expect.stringContaining('Embutidos') });
  });

  it('answers 409 to a name already in the catalog', async () => {
    await add({ name: 'Salmón', category: 'blue' });

    const response = await add({ name: 'salmon', category: 'blue' });

    expect(response.statusCode).toBe(409);
    expect(response.json()).toMatchObject({ code: 'meal-name-already-in-catalog' });
  });

  it.each([
    { name: 'Paella' },
    { name: 'Paella', category: 'red', placement: { ...dinnerOnFridays, mealtimes: ['breakfast'] } },
    { name: 'Paella', category: 'red', placement: { ...dinnerOnFridays, repeatGap: 'two' } },
    { name: 'Paella', category: 'red', placement: { ...dinnerOnFridays, fixed: undefined } },
  ])('answers 400 to a malformed body %o', async (payload) => {
    expect((await add(payload)).statusCode).toBe(400);
  });

  const get = (id: string) => server.inject(`/api/meals/${id}`);
  const edit = (id: string, payload: object) => server.inject({ method: 'PUT', url: `/api/meals/${id}`, payload });

  it('gets a meal by id', async () => {
    const added = (await add({ name: 'Lentejas', category: 'green' })).json();

    const response = await get(added.id);

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual(added);
  });

  it('edits a meal', async () => {
    const { id } = (await add({ name: 'Lentejas', category: 'green' })).json();

    const response = await edit(id, {
      name: 'Lentejas estofadas',
      category: 'blue',
      ingredientIds: [],
      placement: dinnerOnFridays,
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      id,
      name: 'Lentejas estofadas',
      category: 'blue',
      ingredients: [],
      placement: dinnerOnFridays,
      active: true,
    });
    expect(await list()).toEqual([response.json()]);
  });

  it.each([
    [{ name: '  ' }, 400, 'meal-name-required'],
    [{ category: 'yellow' }, 400, 'invalid-category'],
    [{ placement: { ...dinnerOnFridays, mealtimes: [] } }, 400, 'mealtime-required'],
    [{ ingredientIds: [crypto.randomUUID()] }, 400, 'ingredient-not-found'],
    [{ name: 'lentejas' }, 409, 'meal-name-already-in-catalog'],
  ])('rejects editing to %o', async (changes, status, code) => {
    await add({ name: 'Lentejas', category: 'green' });
    const { id } = (await add({ name: 'Garbanzos', category: 'green' })).json();

    const response = await edit(id, {
      name: 'Garbanzos',
      category: 'green',
      ingredientIds: [],
      placement: dinnerOnFridays,
      ...changes,
    });

    expect(response.statusCode).toBe(status);
    expect(response.json()).toEqual({ code, message: expect.any(String) });
  });

  it.each([
    ['a placement', { ingredientIds: [] }],
    ['ingredientIds', { placement: dinnerOnFridays }],
  ])('answers 400 to an edit without %s', async (_, missing) => {
    const { id } = (await add({ name: 'Lentejas', category: 'green' })).json();

    expect((await edit(id, { name: 'Lentejas', category: 'green', ...missing })).statusCode).toBe(400);
  });

  const addIngredient = async (name: string) =>
    (await server.inject({ method: 'POST', url: '/api/ingredients', payload: { name } })).json();

  it('keeps the ingredients of a meal in order, with their current names', async () => {
    const onion = await addIngredient('Cebolla');
    const tomato = await addIngredient('Tomate');
    const added = await add({ name: 'Sofrito', category: 'green', ingredientIds: [tomato.id, onion.id] });

    expect(added.json().ingredients).toEqual([tomato, onion]);
    await server.inject({ method: 'PUT', url: `/api/ingredients/${tomato.id}`, payload: { name: 'Tomate triturado' } });
    expect((await get(added.json().id)).json().ingredients).toEqual([
      { id: tomato.id, name: 'Tomate triturado' },
      onion,
    ]);

    const edited = await edit(added.json().id, {
      name: 'Sofrito',
      category: 'green',
      ingredientIds: [onion.id],
      placement: dinnerOnFridays,
    });
    expect(edited.json().ingredients).toEqual([onion]);
  });

  it('answers 400 to the same ingredient twice', async () => {
    const onion = await addIngredient('Cebolla');

    const response = await add({ name: 'Sofrito', category: 'green', ingredientIds: [onion.id, onion.id] });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({ code: 'duplicate-ingredient', message: expect.any(String) });
  });

  it.each([
    ['getting', () => get(crypto.randomUUID())],
    [
      'editing',
      () =>
        edit(crypto.randomUUID(), {
          name: 'Paella',
          category: 'red',
          ingredientIds: [],
          placement: dinnerOnFridays,
        }),
    ],
  ])('answers 404 to %s an unknown meal', async (_, request) => {
    const response = await request();

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({ code: 'meal-not-found', message: expect.any(String) });
  });

  describe('search and category', () => {
    beforeEach(async () => {
      const lemon = (
        await server.inject({ method: 'POST', url: '/api/ingredients', payload: { name: 'Limón' } })
      ).json();
      await add({ name: 'Salmón al horno', category: 'blue', ingredientIds: [lemon.id] });
      await add({ name: 'Ensalada de pasta', category: 'green' });
      await add({ name: 'Pasta carbonara', category: 'red' });
    });

    const names = async (query: string) => {
      const response = await server.inject(`/api/meals${query}`);
      expect(response.statusCode).toBe(200);
      return response.json().map((meal: { name: string }) => meal.name);
    };

    it('narrows by an ingredient name, ignoring accents', async () => {
      expect(await names('?search=limon')).toEqual(['Salmón al horno']);
    });

    it('narrows by category', async () => {
      expect(await names('?category=red')).toEqual(['Pasta carbonara']);
    });

    it('combines search and category', async () => {
      expect(await names('?search=pasta&category=green')).toEqual(['Ensalada de pasta']);
    });

    it('lists everything for an empty search', async () => {
      expect(await names('?search=')).toHaveLength(3);
    });

    it('answers 400 to an unknown category', async () => {
      const response = await server.inject('/api/meals?category=yellow');

      expect(response.statusCode).toBe(400);
      expect(response.json()).toEqual({ code: 'invalid-category', message: expect.any(String) });
    });
  });

  describe.each([
    ['deactivate', false],
    ['reactivate', true],
  ])('POST /api/meals/:id/%s', (action, activeAfter) => {
    const post = (id: string) => server.inject({ method: 'POST', url: `/api/meals/${id}/${action}` });

    it('changes only the active flag and keeps the meal in the list', async () => {
      const added = (await add({ name: 'Pizza', category: 'red', placement: dinnerOnFridays })).json();
      if (activeAfter) await server.inject({ method: 'POST', url: `/api/meals/${added.id}/deactivate` });

      const response = await post(added.id);

      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual({ ...added, active: activeAfter });
      expect(await list()).toEqual([response.json()]);
    });

    it('answers 404 to an unknown meal', async () => {
      const response = await post(crypto.randomUUID());

      expect(response.statusCode).toBe(404);
      expect(response.json()).toEqual({ code: 'meal-not-found', message: expect.any(String) });
    });
  });

  it('keeps a deactivated meal when it is edited', async () => {
    const { id } = (await add({ name: 'Pizza', category: 'red' })).json();
    await server.inject({ method: 'POST', url: `/api/meals/${id}/deactivate` });

    const response = await edit(id, { name: 'Pizza', category: 'blue', ingredientIds: [], placement: dinnerOnFridays });

    expect(response.json()).toMatchObject({ category: 'blue', active: false });
  });

  describe('deleting', () => {
    const remove = (id: string) => server.inject({ method: 'DELETE', url: `/api/meals/${id}` });
    const plan = async (action: string) => {
      await server.inject({ method: 'POST', url: '/api/week-menus/2026-12-21/generate' });
      if (action === 'confirm') await server.inject({ method: 'POST', url: '/api/week-menus/2026-12-21/confirm' });
    };

    it('deletes an unused meal with nothing to answer', async () => {
      const { id } = (await add({ name: 'Fabada', category: 'red' })).json();

      const response = await remove(id);

      expect(response.statusCode).toBe(204);
      expect(await list()).toEqual([]);
    });

    it('deletes an inactive meal', async () => {
      const { id } = (await add({ name: 'Fabada', category: 'red' })).json();
      await server.inject({ method: 'POST', url: `/api/meals/${id}/deactivate` });

      expect((await remove(id)).statusCode).toBe(204);
    });

    it('answers 409 meal-in-open-week for a meal in a draft', async () => {
      const { id } = (await add({ name: 'Fabada', category: 'red', placement: defaultPlacement })).json();
      await plan('draft');

      const response = await remove(id);

      expect(response.statusCode).toBe(409);
      expect(response.json()).toEqual({ code: 'meal-in-open-week', message: expect.any(String) });
      expect(await list()).toHaveLength(1);
    });

    it('answers 409 meal-served for a meal in a confirmed menu', async () => {
      const { id } = (await add({ name: 'Fabada', category: 'red', placement: defaultPlacement })).json();
      await plan('confirm');

      const response = await remove(id);

      expect(response.statusCode).toBe(409);
      expect(response.json()).toEqual({ code: 'meal-served', message: expect.any(String) });
      expect(await list()).toHaveLength(1);
    });

    it('answers meal-served for a meal confirmed in a week that is no longer open', async () => {
      const { id } = (await add({ name: 'Fabada', category: 'red', placement: defaultPlacement })).json();
      await plan('confirm');
      today = '2027-01-20';

      expect((await remove(id)).json().code).toBe('meal-served');
    });

    it('answers 404 to an unknown meal', async () => {
      const response = await remove(crypto.randomUUID());

      expect(response.statusCode).toBe(404);
      expect(response.json().code).toBe('meal-not-found');
    });
  });
});
