import { afterEach, describe, expect, it } from 'vitest';
import packageJson from '../../../package.json' with { type: 'json' };
import { buildTestServer } from './buildTestServer.ts';

describe('GET /api/health', () => {
  const { server, database } = buildTestServer();

  afterEach(() => server.close());

  it('answers with the application version and closes the database with the server', async () => {
    const response = await server.inject('/api/health');

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: 'ok', version: packageJson.version });

    await server.close();
    expect(database.isOpen).toBe(false);
  });
});
