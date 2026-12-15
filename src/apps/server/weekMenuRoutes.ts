import type { FastifyPluginAsyncZod } from '@fastify/type-provider-zod';
import { z } from 'zod';
import { GenerateWeekMenu } from '../../contexts/planning/application/GenerateWeekMenu.ts';
import { GetOpenWeekMenus } from '../../contexts/planning/application/GetOpenWeekMenus.ts';
import type { Clock } from '../../contexts/planning/domain/Clock.ts';
import type { MealCatalog } from '../../contexts/planning/domain/MealCatalog.ts';
import type { ServedHistory } from '../../contexts/planning/domain/ServedHistory.ts';
import type { WeekMenuEventPublisher } from '../../contexts/planning/domain/WeekMenuEventPublisher.ts';
import type { WeekMenuRepository } from '../../contexts/planning/domain/WeekMenuRepository.ts';
import { ChangeOpenWeekMenu } from '../../contexts/planning/application/ChangeOpenWeekMenu.ts';
import { ConfirmWeekMenu } from '../../contexts/planning/application/ConfirmWeekMenu.ts';
import { EmptySlot } from '../../contexts/planning/application/EmptySlot.ts';
import { FillSlot } from '../../contexts/planning/application/FillSlot.ts';
import { ListDestinations } from '../../contexts/planning/application/ListDestinations.ts';
import { MoveMeal } from '../../contexts/planning/application/MoveMeal.ts';
import { PinSlot } from '../../contexts/planning/application/PinSlot.ts';
import { ReplaceMeal } from '../../contexts/planning/application/ReplaceMeal.ts';
import { SearchReplacements } from '../../contexts/planning/application/SearchReplacements.ts';
import { SuggestMeals } from '../../contexts/planning/application/SuggestMeals.ts';
import { UnpinSlot } from '../../contexts/planning/application/UnpinSlot.ts';
import { MealInactiveError } from '../../contexts/planning/domain/MealInactiveError.ts';
import { MealNotFoundError } from '../../contexts/planning/domain/MealNotFoundError.ts';
import { MealTwiceInWeekError } from '../../contexts/planning/domain/MealTwiceInWeekError.ts';
import { MenuAlreadyConfirmedError } from '../../contexts/planning/domain/MenuAlreadyConfirmedError.ts';
import { MoveToSameSlotError } from '../../contexts/planning/domain/MoveToSameSlotError.ts';
import { NoMealFitsError } from '../../contexts/planning/domain/NoMealFitsError.ts';
import { SlotHasMealError } from '../../contexts/planning/domain/SlotHasMealError.ts';
import { SlotHasNoMealError } from '../../contexts/planning/domain/SlotHasNoMealError.ts';
import { SlotNotInWeekError } from '../../contexts/planning/domain/SlotNotInWeekError.ts';
import { WeekMenuNotFoundError } from '../../contexts/planning/domain/WeekMenuNotFoundError.ts';
import { WeekNotOpenError } from '../../contexts/planning/domain/WeekNotOpenError.ts';
import { WeekNotNextError } from '../../contexts/planning/domain/WeekNotNextError.ts';
import { InvalidDateError } from '../../contexts/shared-kernel/InvalidDateError.ts';
import { InvalidWeekError } from '../../contexts/shared-kernel/InvalidWeekError.ts';
import { mealtimeValues } from '../../contexts/shared-kernel/Mealtime.ts';
import {
  destinationsSchema,
  moveMealSchema,
  openWeekMenusSchema,
  replaceMealSchema,
  replacementsSchema,
  weekMenuErrorSchema,
  weekMenuSchema,
  type WeekMenuErrorCode,
} from '../contracts/weekMenus.ts';

const domainErrors: [new (...args: never[]) => Error, 400 | 404 | 409 | 422, WeekMenuErrorCode][] = [
  [InvalidWeekError, 400, 'invalid-week'],
  [InvalidDateError, 400, 'invalid-date'],
  [WeekMenuNotFoundError, 404, 'week-menu-not-found'],
  [SlotNotInWeekError, 404, 'slot-not-found'],
  [WeekNotOpenError, 409, 'week-not-open'],
  [WeekNotNextError, 409, 'week-not-next'],
  [MenuAlreadyConfirmedError, 409, 'menu-already-confirmed'],
  [SlotHasNoMealError, 409, 'slot-has-no-meal'],
  [SlotHasMealError, 409, 'slot-has-meal'],
  [MealNotFoundError, 404, 'meal-not-found'],
  [MealTwiceInWeekError, 409, 'meal-already-in-week'],
  [MealInactiveError, 409, 'meal-inactive'],
  [MoveToSameSlotError, 409, 'move-to-same-slot'],
  [NoMealFitsError, 422, 'no-meal-fits'],
];

export const weekMenuRoutes: FastifyPluginAsyncZod<{
  menus: WeekMenuRepository;
  catalog: MealCatalog;
  clock: Clock;
  history: ServedHistory;
  random: () => number;
  publisher: WeekMenuEventPublisher;
}> = async (server, { menus, catalog, clock, history, random, publisher }) => {
  const getOpenWeekMenus = new GetOpenWeekMenus(menus, catalog, clock, history);
  const generateWeekMenu = new GenerateWeekMenu(menus, catalog, clock, history, random);
  const change = new ChangeOpenWeekMenu(menus, catalog, clock, history, publisher);
  const confirmWeekMenu = new ConfirmWeekMenu(change);
  const moveMeal = new MoveMeal(change);
  const listDestinations = new ListDestinations(menus, catalog, clock, history);
  const replaceMeal = new ReplaceMeal(change);
  const searchReplacements = new SearchReplacements(menus, catalog, clock, history);
  const suggestMeals = new SuggestMeals(menus, catalog, clock, history, random);
  const slotChanges = {
    pin: new PinSlot(change),
    unpin: new UnpinSlot(change),
    empty: new EmptySlot(change),
    fill: new FillSlot(change, random),
  };

  server.setErrorHandler((error, _request, reply) => {
    const known = domainErrors.find(([type]) => error instanceof type);
    if (!known) return reply.send(error);

    const [, status, code] = known;
    return reply.code(status).send({ code, message: (error as Error).message });
  });

  server.get('/api/week-menus/open', { schema: { response: { 200: openWeekMenusSchema } } }, () =>
    getOpenWeekMenus.run(),
  );

  server.post(
    '/api/week-menus/:week/generate',
    {
      schema: {
        params: z.object({ week: z.string() }),
        response: { 200: weekMenuSchema, 400: weekMenuErrorSchema, 409: weekMenuErrorSchema },
      },
    },
    (request) => generateWeekMenu.run(request.params),
  );

  server.post(
    '/api/week-menus/:week/confirm',
    {
      schema: {
        params: z.object({ week: z.string() }),
        response: { 200: weekMenuSchema, 400: weekMenuErrorSchema, 404: weekMenuErrorSchema, 409: weekMenuErrorSchema },
      },
    },
    (request) => confirmWeekMenu.run(request.params),
  );

  const slotParams = z.object({ week: z.string(), date: z.string(), mealtime: z.enum(mealtimeValues) });
  const slotErrors = {
    400: weekMenuErrorSchema,
    404: weekMenuErrorSchema,
    409: weekMenuErrorSchema,
    422: weekMenuErrorSchema,
  };

  server.get(
    '/api/week-menus/:week/slots/:date/:mealtime/suggestions',
    { schema: { params: slotParams, response: { 200: replacementsSchema, ...slotErrors } } },
    (request) => suggestMeals.run(request.params),
  );

  server.get(
    '/api/week-menus/:week/slots/:date/:mealtime/replacements',
    {
      schema: {
        params: slotParams,
        querystring: z.object({ search: z.string().default('') }),
        response: { 200: replacementsSchema, ...slotErrors },
      },
    },
    (request) => searchReplacements.run({ ...request.params, ...request.query }),
  );

  server.get(
    '/api/week-menus/:week/slots/:date/:mealtime/destinations',
    { schema: { params: slotParams, response: { 200: destinationsSchema, ...slotErrors } } },
    (request) => listDestinations.run(request.params),
  );

  server.post(
    '/api/week-menus/:week/slots/:date/:mealtime/move',
    { schema: { params: slotParams, body: moveMealSchema, response: { 200: weekMenuSchema, ...slotErrors } } },
    (request) => moveMeal.run({ ...request.params, ...request.body }),
  );

  server.post(
    '/api/week-menus/:week/slots/:date/:mealtime/replace',
    { schema: { params: slotParams, body: replaceMealSchema, response: { 200: weekMenuSchema, ...slotErrors } } },
    (request) => replaceMeal.run({ ...request.params, ...request.body }),
  );

  for (const [action, change] of Object.entries(slotChanges)) {
    server.post(
      `/api/week-menus/:week/slots/:date/:mealtime/${action}`,
      { schema: { params: slotParams, response: { 200: weekMenuSchema, ...slotErrors } } },
      (request) => change.run(request.params),
    );
  }
};
