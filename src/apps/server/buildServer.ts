import type { Database } from 'node:sqlite';
import { serializerCompiler, validatorCompiler } from '@fastify/type-provider-zod';
import Fastify, { type FastifyInstance } from 'fastify';
import { ListMeals } from '../../contexts/catalog/application/ListMeals.ts';
import { SqliteIngredientRepository } from '../../contexts/catalog/infrastructure/SqliteIngredientRepository.ts';
import { SqliteMealRepository } from '../../contexts/catalog/infrastructure/SqliteMealRepository.ts';
import type { Clock } from '../../contexts/planning/domain/Clock.ts';
import { CatalogMealCatalog } from '../../contexts/planning/infrastructure/CatalogMealCatalog.ts';
import { FindMealUse } from '../../contexts/planning/application/FindMealUse.ts';
import { PlanningMealUsage } from '../../contexts/planning/infrastructure/PlanningMealUsage.ts';
import { SqliteServedHistory } from '../../contexts/planning/infrastructure/SqliteServedHistory.ts';
import { SqliteWeekMenuRepository } from '../../contexts/planning/infrastructure/SqliteWeekMenuRepository.ts';
import { SystemClock } from '../../contexts/planning/infrastructure/SystemClock.ts';
import type { WeekMenuEvent } from '../../contexts/planning/domain/WeekMenuEvent.ts';
import { InProcessEventBus } from '../../platform/events/InProcessEventBus.ts';
import { healthRoutes } from './healthRoutes.ts';
import { ingredientRoutes } from './ingredientRoutes.ts';
import { mealRoutes } from './mealRoutes.ts';
import { serveWeb } from './serveWeb.ts';
import { weekMenuRoutes } from './weekMenuRoutes.ts';

interface ServerOptions {
  database: Database;
  logger: boolean;
  webRoot?: string;
  clock?: Clock;
  random?: () => number;
  eventHandlers?: ((event: WeekMenuEvent) => Promise<void> | void)[];
}

export function buildServer({
  database,
  logger,
  webRoot,
  clock = new SystemClock(),
  random = Math.random,
  eventHandlers = [],
}: ServerOptions): FastifyInstance {
  const server = Fastify({ logger });
  server.setValidatorCompiler(validatorCompiler);
  server.setSerializerCompiler(serializerCompiler);
  server.addHook('onClose', async () => database.close());
  server.register(healthRoutes);
  const ingredients = new SqliteIngredientRepository(database);
  const meals = new SqliteMealRepository(database);
  const menus = new SqliteWeekMenuRepository(database);
  const history = new SqliteServedHistory(database);
  const usage = new PlanningMealUsage(new FindMealUse(menus, clock, history));
  server.register(mealRoutes, { meals, ingredients, usage });
  server.register(ingredientRoutes, { ingredients, meals });
  const catalog = new CatalogMealCatalog(new ListMeals(meals, ingredients));
  const events = new InProcessEventBus<WeekMenuEvent>((error, event) =>
    server.log.error({ err: error, event: event.type, week: event.week }, 'An event handler failed'),
  );
  eventHandlers.forEach((handler) => events.subscribe(handler));
  server.register(weekMenuRoutes, { menus, catalog, clock, history, random, publisher: events });
  if (webRoot) serveWeb(server, webRoot);
  return server;
}
