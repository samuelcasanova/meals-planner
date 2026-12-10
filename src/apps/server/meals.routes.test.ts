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
});
