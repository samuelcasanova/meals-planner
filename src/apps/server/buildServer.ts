import type { Database } from 'node:sqlite';
import { serializerCompiler, validatorCompiler } from '@fastify/type-provider-zod';
import Fastify, { type FastifyInstance } from 'fastify';
import { SqliteIngredientRepository } from '../../contexts/catalog/infrastructure/SqliteIngredientRepository.ts';
import { SqliteMealRepository } from '../../contexts/catalog/infrastructure/SqliteMealRepository.ts';
import { healthRoutes } from './healthRoutes.ts';
import { ingredientRoutes } from './ingredientRoutes.ts';
import { mealRoutes } from './mealRoutes.ts';
import { serveWeb } from './serveWeb.ts';

interface ServerOptions {
  database: Database;
  logger: boolean;
  webRoot?: string;
}

export function buildServer({ database, logger, webRoot }: ServerOptions): FastifyInstance {
  const server = Fastify({ logger });
  server.setValidatorCompiler(validatorCompiler);
  server.setSerializerCompiler(serializerCompiler);
  server.addHook('onClose', async () => database.close());
  server.register(healthRoutes);
  const ingredients = new SqliteIngredientRepository(database);
  const meals = new SqliteMealRepository(database);
  server.register(mealRoutes, { meals, ingredients });
  server.register(ingredientRoutes, { ingredients, meals });
  if (webRoot) serveWeb(server, webRoot);
  return server;
}
