import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { buildTestServer } from './buildTestServer.ts';

describe('/api/meals', () => {
  let server: ReturnType<typeof buildTestServer>['server'];

  beforeEach(() => {
    server = buildTestServer().server;
  });

  afterEach(() => server.close());

  const add = (payload: object) => server.inject({ method: 'POST', url: '/api/meals', payload });
  const list = async () => (await server.inject('/api/meals')).json();

  it('adds a meal and lists it', async () => {
    const response = await add({ name: '  Lentejas ', category: 'green' });

    expect(response.statusCode).toBe(201);
    expect(response.json()).toEqual({ id: expect.any(String), name: 'Lentejas', category: 'green', active: true });
    expect(await list()).toEqual([response.json()]);
  });

  it.each([
    [{ name: '  ', category: 'green' }, 400, 'meal-name-required'],
    [{ name: 'Paella', category: 'yellow' }, 400, 'invalid-category'],
  ])('rejects %o', async (payload, status, code) => {
    const response = await add(payload);

    expect(response.statusCode).toBe(status);
    expect(response.json()).toEqual({ code, message: expect.any(String) });
    expect(await list()).toEqual([]);
  });

  it('answers 409 to a name already in the catalog', async () => {
    await add({ name: 'Salmón', category: 'blue' });

    const response = await add({ name: 'salmon', category: 'blue' });

    expect(response.statusCode).toBe(409);
    expect(response.json()).toMatchObject({ code: 'meal-name-already-in-catalog' });
  });

  it('answers 400 to a body without the required fields', async () => {
    expect((await add({ name: 'Paella' })).statusCode).toBe(400);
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

    const response = await edit(id, { name: 'Lentejas estofadas', category: 'blue' });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ id, name: 'Lentejas estofadas', category: 'blue', active: true });
    expect(await list()).toEqual([response.json()]);
  });

  it.each([
    [{ name: '  ', category: 'green' }, 400, 'meal-name-required'],
    [{ name: 'Garbanzos', category: 'yellow' }, 400, 'invalid-category'],
    [{ name: 'lentejas', category: 'green' }, 409, 'meal-name-already-in-catalog'],
  ])('rejects editing to %o', async (payload, status, code) => {
    await add({ name: 'Lentejas', category: 'green' });
    const { id } = (await add({ name: 'Garbanzos', category: 'green' })).json();

    const response = await edit(id, payload);

    expect(response.statusCode).toBe(status);
    expect(response.json()).toEqual({ code, message: expect.any(String) });
  });

  it('answers 400 to an edit without the required fields', async () => {
    const { id } = (await add({ name: 'Lentejas', category: 'green' })).json();

    expect((await edit(id, { name: 'Lentejas' })).statusCode).toBe(400);
  });

  it.each([
    ['getting', () => get(crypto.randomUUID())],
    ['editing', () => edit(crypto.randomUUID(), { name: 'Paella', category: 'red' })],
  ])('answers 404 to %s an unknown meal', async (_, request) => {
    const response = await request();

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({ code: 'meal-not-found', message: expect.any(String) });
  });
});
