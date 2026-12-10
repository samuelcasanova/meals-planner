import fastifyStatic from '@fastify/static';
import type { FastifyInstance } from 'fastify';

const isApiPath = (url: string) => /^\/api(\/|\?|$)/.test(url);

export function serveWeb(server: FastifyInstance, webRoot: string): void {
  server.register(fastifyStatic, { root: webRoot });
  server.setNotFoundHandler((request, reply) => {
    if (request.method === 'GET' && !isApiPath(request.url)) return reply.sendFile('index.html');

    const message = `Route ${request.method}:${request.url} not found`;
    return reply.code(404).send({ message, error: 'Not Found', statusCode: 404 });
  });
}
