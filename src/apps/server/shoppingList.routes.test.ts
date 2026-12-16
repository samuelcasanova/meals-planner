import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { buildTestServer } from './buildTestServer.ts';

const week = '2026-12-21';
const monday = `/api/week-menus/${week}/slots/${week}/lunch`;

describe('/api/shopping-list', () => {
  let server: ReturnType<typeof buildTestServer>['server'];

  beforeEach(() => {
    server = buildTestServer({ clock: { today: () => '2026-12-20' } }).server;
  });

  afterEach(() => server.close());

  const post = async (url: string, payload?: object) => {
    const response = await server.inject({ method: 'POST', url, payload });
    expect(response.statusCode).toBeLessThan(300);
    return response.body === '' ? undefined : response.json();
  };

  const addMeal = async (name: string, ingredientName: string, weekdays: string[]) => {
    const ingredient = await post('/api/ingredients', { name: ingredientName });
    const meal = await post('/api/meals', {
      name,
      category: 'green',
      ingredientIds: [ingredient.id],
      placement: { mealtimes: ['lunch'], weekdays, season: [], repeatGap: 2 },
    });
    return { id: meal.id, ingredientId: ingredient.id };
  };

  const readList = async () => {
    const response = await server.inject('/api/shopping-list');
    expect(response.statusCode).toBe(200);
    return response.json();
  };

  it('is empty without a confirmed menu', async () => {
    await addMeal('Lentejas', 'Chorizo', ['monday']);
    await post(`/api/week-menus/${week}/generate`);

    expect(await readList()).toEqual([]);
  });

  it('follows a menu from its confirmation to a replaced meal', async () => {
    const lentejas = await addMeal('Lentejas', 'Chorizo', ['monday']);
    const tortilla = await addMeal('Tortilla', 'Huevos', ['tuesday']);
    await post(`/api/week-menus/${week}/generate`);
    await post(`/api/week-menus/${week}/slots/2026-12-22/lunch/empty`);

    await post(`/api/week-menus/${week}/confirm`);
    expect(await readList()).toEqual([{ id: lentejas.ingredientId, name: 'Chorizo', meals: ['Lentejas'] }]);

    await post(`${monday}/replace`, { mealId: tortilla.id });
    expect(await readList()).toEqual([{ id: tortilla.ingredientId, name: 'Huevos', meals: ['Tortilla'] }]);
  });

  it('is empty once cleared, and stays empty after the meal moves', async () => {
    await addMeal('Lentejas', 'Chorizo', ['monday']);
    await post(`/api/week-menus/${week}/generate`);
    await post(`/api/week-menus/${week}/confirm`);

    await post('/api/shopping-list/clear');
    expect(await readList()).toEqual([]);

    await post(`${monday}/move`, { to: { date: '2026-12-22', mealtime: 'lunch' } });
    expect(await readList()).toEqual([]);
  });
});
