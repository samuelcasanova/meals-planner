import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildTestServer } from './buildTestServer.ts';

describe('the built web', () => {
  let webRoot: string;
  let server: ReturnType<typeof buildTestServer>['server'];

  beforeAll(() => {
    webRoot = mkdtempSync(join(tmpdir(), 'web-'));
    writeFileSync(join(webRoot, 'index.html'), '<h1>Platos</h1>');
    writeFileSync(join(webRoot, 'app.js'), 'console.log(1)');
    server = buildTestServer({ webRoot }).server;
  });

  afterAll(async () => {
    await server.close();
    rmSync(webRoot, { recursive: true });
  });

  it.each(['/', '/platos', '/platos?filter=1'])('answers %s with the application', async (url) => {
    const response = await server.inject(url);

    expect(response.statusCode).toBe(200);
    expect(response.body).toBe('<h1>Platos</h1>');
  });

  it('serves its files', async () => {
    expect((await server.inject('/app.js')).body).toBe('console.log(1)');
  });

  it.each([
    ['GET', '/api/unknown'],
    ['GET', '/api'],
    ['POST', '/platos'],
  ] as const)('answers %s %s with a JSON 404', async (method, url) => {
    const response = await server.inject({ method, url });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toMatchObject({ statusCode: 404 });
  });
});
