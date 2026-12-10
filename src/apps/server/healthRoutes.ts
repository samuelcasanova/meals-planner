import type { FastifyPluginAsyncZod } from '@fastify/type-provider-zod';
import packageJson from '../../../package.json' with { type: 'json' };
import { healthSchema } from '../contracts/health.ts';

export const healthRoutes: FastifyPluginAsyncZod = async (server) => {
  server.get('/api/health', { schema: { response: { 200: healthSchema } } }, async () => ({
    status: 'ok' as const,
    version: packageJson.version,
  }));
};
