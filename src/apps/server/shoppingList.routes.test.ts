import type { Database } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AddIngredient } from '../../contexts/catalog/application/AddIngredient.ts';
import { AddMeal } from '../../contexts/catalog/application/AddMeal.ts';
import { SqliteIngredientRepository } from '../../contexts/catalog/infrastructure/SqliteIngredientRepository.ts';
import { SqliteMealRepository } from '../../contexts/catalog/infrastructure/SqliteMealRepository.ts';
import { WeekMenu } from '../../contexts/planning/domain/WeekMenu.ts';
import { SqliteWeekMenuRepository } from '../../contexts/planning/infrastructure/SqliteWeekMenuRepository.ts';
import { MealId } from '../../contexts/shared-kernel/MealId.ts';
import { WeekId } from '../../contexts/shared-kernel/WeekId.ts';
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
      placement: { mealtimes: ['lunch'], weekdays, season: [], repeatGap: 2, fixed: false },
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

describe('/api/shopping-list at start-up', () => {
  const buildWithUnheardConfirmation = async (mealId: (database: Database) => Promise<string>) => {
    const { database, server } = buildTestServer({ clock: { today: () => '2026-12-20' } });
    const menu = WeekMenu.generate(
      WeekId.from(week),
      new Map([[`${week} lunch`, MealId.from(await mealId(database))]]),
    );
    await new SqliteWeekMenuRepository(database).save(menu.confirm());
    return server;
  };

  it('has the needs of a menu confirmed before the server was built', async () => {
    const server = await buildWithUnheardConfirmation(async (database) => {
      const ingredients = new SqliteIngredientRepository(database);
      const chorizo = await new AddIngredient(ingredients).run({ name: 'Chorizo' });
      const addMeal = new AddMeal(new SqliteMealRepository(database), ingredients);
      return (await addMeal.run({ name: 'Lentejas', category: 'green', ingredientIds: [chorizo.id] })).id;
    });

    const response = await server.inject('/api/shopping-list');

    expect(response.json()).toMatchObject([{ name: 'Chorizo', meals: ['Lentejas'] }]);
    await server.close();
  });

  it('logs a failed recovery and keeps answering', async () => {
    const server = await buildWithUnheardConfirmation(async () => 'gone');
    const logged = vi.spyOn(server.log, 'error');

    const response = await server.inject('/api/shopping-list');

    expect(response.statusCode).toBe(200);
    expect(logged).toHaveBeenCalledWith(
      { err: expect.objectContaining({ name: 'MealMissingFromCatalogError' }) },
      'Recovering missed menu changes failed',
    );
    await server.close();
  });
});
