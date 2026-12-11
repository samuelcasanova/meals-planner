import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { buildTestServer } from './buildTestServer.ts';

describe('/api/ingredients', () => {
  let server: ReturnType<typeof buildTestServer>['server'];

  beforeEach(() => {
    server = buildTestServer().server;
  });

  afterEach(() => server.close());

  const add = (payload: object) => server.inject({ method: 'POST', url: '/api/ingredients', payload });
  const list = async () => (await server.inject('/api/ingredients')).json();

  it('adds an ingredient and lists it', async () => {
    const response = await add({ name: '  Ajo ' });

    expect(response.statusCode).toBe(201);
    expect(response.json()).toEqual({ id: expect.any(String), name: 'Ajo' });
    expect(await list()).toEqual([response.json()]);
  });

  it('answers 400 to an empty name', async () => {
    const response = await add({ name: '  ' });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({ code: 'ingredient-name-required', message: expect.any(String) });
  });

  it('answers 409 to a name already in the list', async () => {
    await add({ name: 'Limón' });

    const response = await add({ name: 'limon' });

    expect(response.statusCode).toBe(409);
    expect(response.json()).toMatchObject({ code: 'ingredient-name-already-in-list' });
  });

  it('answers 400 to a body without a name', async () => {
    expect((await add({})).statusCode).toBe(400);
  });

  const rename = (id: string, name: string) =>
    server.inject({ method: 'PUT', url: `/api/ingredients/${id}`, payload: { name } });

  it('renames an ingredient', async () => {
    const { id } = (await add({ name: 'Tomate' })).json();

    const response = await rename(id, 'Tomate triturado');

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ id, name: 'Tomate triturado' });
    expect(await list()).toEqual([response.json()]);
  });

  it.each([
    ['  ', 400, 'ingredient-name-required'],
    ['puerro', 409, 'ingredient-name-already-in-list'],
  ])('rejects renaming to "%s"', async (name, status, code) => {
    await add({ name: 'Puerro' });
    const { id } = (await add({ name: 'Cebolla' })).json();

    const response = await rename(id, name);

    expect(response.statusCode).toBe(status);
    expect(response.json()).toMatchObject({ code });
  });

  it('answers 404 to renaming an unknown ingredient', async () => {
    const response = await rename(crypto.randomUUID(), 'Ajo');

    expect(response.statusCode).toBe(404);
    expect(response.json()).toMatchObject({ code: 'ingredient-not-found' });
  });
});
