import type { FastifyPluginAsyncZod } from '@fastify/type-provider-zod';
import { z } from 'zod';
import { AddMeal } from '../../contexts/catalog/application/AddMeal.ts';
import { EditMeal } from '../../contexts/catalog/application/EditMeal.ts';
import { GetMeal } from '../../contexts/catalog/application/GetMeal.ts';
import { ListMeals } from '../../contexts/catalog/application/ListMeals.ts';
import { InvalidCategoryError } from '../../contexts/catalog/domain/InvalidCategoryError.ts';
import { InvalidPlacementError } from '../../contexts/catalog/domain/InvalidPlacementError.ts';
import { MealNameAlreadyInCatalogError } from '../../contexts/catalog/domain/MealNameAlreadyInCatalogError.ts';
import { MealNameRequiredError } from '../../contexts/catalog/domain/MealNameRequiredError.ts';
import { MealNotFoundError } from '../../contexts/catalog/domain/MealNotFoundError.ts';
import { MealtimeRequiredError } from '../../contexts/catalog/domain/MealtimeRequiredError.ts';
import { WeekdayRequiredError } from '../../contexts/catalog/domain/WeekdayRequiredError.ts';
import type { MealRepository } from '../../contexts/catalog/domain/MealRepository.ts';
import {
  addMealSchema,
  editMealSchema,
  mealErrorSchema,
  mealSchema,
  mealsSchema,
  type MealErrorCode,
} from '../contracts/meals.ts';

const domainErrors: [new (...args: never[]) => Error, 400 | 404 | 409, MealErrorCode][] = [
  [MealNameRequiredError, 400, 'meal-name-required'],
  [InvalidCategoryError, 400, 'invalid-category'],
  [MealtimeRequiredError, 400, 'mealtime-required'],
  [WeekdayRequiredError, 400, 'weekday-required'],
  [InvalidPlacementError, 400, 'invalid-placement'],
  [MealNameAlreadyInCatalogError, 409, 'meal-name-already-in-catalog'],
  [MealNotFoundError, 404, 'meal-not-found'],
];

export const mealRoutes: FastifyPluginAsyncZod<{ meals: MealRepository }> = async (server, { meals }) => {
  const addMeal = new AddMeal(meals);
  const listMeals = new ListMeals(meals);
  const getMeal = new GetMeal(meals);
  const editMeal = new EditMeal(meals);

  server.setErrorHandler((error, _request, reply) => {
    const known = domainErrors.find(([type]) => error instanceof type);
    if (!known) return reply.send(error);

    const [, status, code] = known;
    return reply.code(status).send({ code, message: (error as Error).message });
  });

  server.get('/api/meals', { schema: { response: { 200: mealsSchema } } }, () => listMeals.run());

  server.post(
    '/api/meals',
    { schema: { body: addMealSchema, response: { 201: mealSchema, 409: mealErrorSchema } } },
    async (request, reply) => reply.code(201).send(await addMeal.run(request.body)),
  );

  const byId = z.object({ id: z.string() });

  server.get(
    '/api/meals/:id',
    { schema: { params: byId, response: { 200: mealSchema, 404: mealErrorSchema } } },
    (request) => getMeal.run(request.params),
  );

  server.put(
    '/api/meals/:id',
    {
      schema: {
        params: byId,
        body: editMealSchema,
        response: { 200: mealSchema, 404: mealErrorSchema, 409: mealErrorSchema },
      },
    },
    (request) => editMeal.run({ id: request.params.id, ...request.body }),
  );
};
