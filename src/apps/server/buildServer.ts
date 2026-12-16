import type { Database } from 'node:sqlite';
import { serializerCompiler, validatorCompiler } from '@fastify/type-provider-zod';
import Fastify, { type FastifyInstance } from 'fastify';
import { ListIngredients } from '../../contexts/catalog/application/ListIngredients.ts';
import { ListMeals } from '../../contexts/catalog/application/ListMeals.ts';
import { SqliteIngredientRepository } from '../../contexts/catalog/infrastructure/SqliteIngredientRepository.ts';
import { SqliteMealRepository } from '../../contexts/catalog/infrastructure/SqliteMealRepository.ts';
import type { Clock } from '../../contexts/planning/domain/Clock.ts';
import { CatalogMealCatalog } from '../../contexts/planning/infrastructure/CatalogMealCatalog.ts';
import { FindMealUse } from '../../contexts/planning/application/FindMealUse.ts';
import { ListOpenConfirmedMenus } from '../../contexts/planning/application/ListOpenConfirmedMenus.ts';
import { PlanningMealUsage } from '../../contexts/planning/infrastructure/PlanningMealUsage.ts';
import { SqliteServedHistory } from '../../contexts/planning/infrastructure/SqliteServedHistory.ts';
import { SqliteWeekMenuRepository } from '../../contexts/planning/infrastructure/SqliteWeekMenuRepository.ts';
import { SystemClock } from '../../contexts/planning/infrastructure/SystemClock.ts';
import type { WeekMenuEvent } from '../../contexts/planning/domain/WeekMenuEvent.ts';
import { ReconcileWeekNeeds } from '../../contexts/shopping/application/ReconcileWeekNeeds.ts';
import { RecoverMissedChanges } from '../../contexts/shopping/application/RecoverMissedChanges.ts';
import { CatalogShoppingCatalog } from '../../contexts/shopping/infrastructure/CatalogShoppingCatalog.ts';
import { PlanningConfirmedMenus } from '../../contexts/shopping/infrastructure/PlanningConfirmedMenus.ts';
import { SqliteWeekNeedsRepository } from '../../contexts/shopping/infrastructure/SqliteWeekNeedsRepository.ts';
import { InProcessEventBus } from '../../platform/events/InProcessEventBus.ts';
import { healthRoutes } from './healthRoutes.ts';
import { ingredientRoutes } from './ingredientRoutes.ts';
import { mealRoutes } from './mealRoutes.ts';
import { serveWeb } from './serveWeb.ts';
import { shoppingListRoutes } from './shoppingListRoutes.ts';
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
  const listMeals = new ListMeals(meals, ingredients);
  const catalog = new CatalogMealCatalog(listMeals);
  const events = new InProcessEventBus<WeekMenuEvent>((error, event) =>
    server.log.error({ err: error, event: event.type, week: event.week }, 'An event handler failed'),
  );
  const needs = new SqliteWeekNeedsRepository(database);
  const shoppingCatalog = new CatalogShoppingCatalog(listMeals, new ListIngredients(ingredients));
  const reconcileWeekNeeds = new ReconcileWeekNeeds(needs, shoppingCatalog, clock);
  events.subscribe((event) => reconcileWeekNeeds.run(event));
  const recoverMissedChanges = new RecoverMissedChanges(
    new PlanningConfirmedMenus(new ListOpenConfirmedMenus(menus, clock)),
    reconcileWeekNeeds,
  );
  server.addHook('onReady', async () => {
    try {
      await recoverMissedChanges.run();
    } catch (error) {
      server.log.error({ err: error }, 'Recovering missed menu changes failed');
    }
  });
  eventHandlers.forEach((handler) => events.subscribe(handler));
  server.register(weekMenuRoutes, { menus, catalog, clock, history, random, publisher: events });
  server.register(shoppingListRoutes, { needs, catalog: shoppingCatalog });
  if (webRoot) serveWeb(server, webRoot);
  return server;
}
