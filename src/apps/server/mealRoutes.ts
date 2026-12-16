import type { FastifyPluginAsyncZod } from '@fastify/type-provider-zod';
import { z } from 'zod';
import { AddMeal } from '../../contexts/catalog/application/AddMeal.ts';
import { DeactivateMeal } from '../../contexts/catalog/application/DeactivateMeal.ts';
import { DeleteMeal } from '../../contexts/catalog/application/DeleteMeal.ts';
import { EditMeal } from '../../contexts/catalog/application/EditMeal.ts';
import { GetMeal } from '../../contexts/catalog/application/GetMeal.ts';
import { ListMeals } from '../../contexts/catalog/application/ListMeals.ts';
import type { MealUsage } from '../../contexts/catalog/application/MealUsage.ts';
import { ReactivateMeal } from '../../contexts/catalog/application/ReactivateMeal.ts';
import { DuplicateIngredientError } from '../../contexts/catalog/domain/DuplicateIngredientError.ts';
import { FixedMealNeedsOneSlotError } from '../../contexts/catalog/domain/FixedMealNeedsOneSlotError.ts';
import { FixedSlotTakenError } from '../../contexts/catalog/domain/FixedSlotTakenError.ts';
import { IngredientNotFoundError } from '../../contexts/catalog/domain/IngredientNotFoundError.ts';
import type { IngredientRepository } from '../../contexts/catalog/domain/IngredientRepository.ts';
import { InvalidCategoryError } from '../../contexts/catalog/domain/InvalidCategoryError.ts';
import { InvalidPlacementError } from '../../contexts/catalog/domain/InvalidPlacementError.ts';
import { MealInOpenWeekError } from '../../contexts/catalog/domain/MealInOpenWeekError.ts';
import { MealNameAlreadyInCatalogError } from '../../contexts/catalog/domain/MealNameAlreadyInCatalogError.ts';
import { MealNameRequiredError } from '../../contexts/catalog/domain/MealNameRequiredError.ts';
import { MealNotFoundError } from '../../contexts/catalog/domain/MealNotFoundError.ts';
import { MealServedError } from '../../contexts/catalog/domain/MealServedError.ts';
import { MealtimeRequiredError } from '../../contexts/catalog/domain/MealtimeRequiredError.ts';
import { WeekdayRequiredError } from '../../contexts/catalog/domain/WeekdayRequiredError.ts';
import type { MealRepository } from '../../contexts/catalog/domain/MealRepository.ts';
import {
  addMealSchema,
  editMealSchema,
  listMealsQuerySchema,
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
  [FixedMealNeedsOneSlotError, 400, 'fixed-meal-needs-one-slot'],
  [FixedSlotTakenError, 409, 'fixed-slot-taken'],
  [IngredientNotFoundError, 400, 'ingredient-not-found'],
  [DuplicateIngredientError, 400, 'duplicate-ingredient'],
  [MealNameAlreadyInCatalogError, 409, 'meal-name-already-in-catalog'],
  [MealNotFoundError, 404, 'meal-not-found'],
  [MealServedError, 409, 'meal-served'],
  [MealInOpenWeekError, 409, 'meal-in-open-week'],
];

export const mealRoutes: FastifyPluginAsyncZod<{
  meals: MealRepository;
  ingredients: IngredientRepository;
  usage: MealUsage;
}> = async (server, { meals, ingredients, usage }) => {
  const addMeal = new AddMeal(meals, ingredients);
  const listMeals = new ListMeals(meals, ingredients);
  const getMeal = new GetMeal(meals, ingredients);
  const editMeal = new EditMeal(meals, ingredients);
  const deleteMeal = new DeleteMeal(meals, usage);
  const deactivateMeal = new DeactivateMeal(meals, ingredients);
  const reactivateMeal = new ReactivateMeal(meals, ingredients);

  server.setErrorHandler((error, _request, reply) => {
    const known = domainErrors.find(([type]) => error instanceof type);
    if (!known) return reply.send(error);

    const [, status, code] = known;
    return reply.code(status).send({ code, message: (error as Error).message });
  });

  server.get(
    '/api/meals',
    { schema: { querystring: listMealsQuerySchema, response: { 200: mealsSchema, 400: mealErrorSchema } } },
    (request) => listMeals.run(request.query),
  );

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

  server.delete(
    '/api/meals/:id',
    { schema: { params: byId, response: { 204: z.null(), 404: mealErrorSchema, 409: mealErrorSchema } } },
    async (request, reply) => {
      await deleteMeal.run(request.params);
      return reply.code(204).send(null);
    },
  );

  for (const [action, change] of [
    ['deactivate', deactivateMeal],
    ['reactivate', reactivateMeal],
  ] as const) {
    server.post(
      `/api/meals/:id/${action}`,
      { schema: { params: byId, response: { 200: mealSchema, 404: mealErrorSchema } } },
      (request) => change.run(request.params),
    );
  }
};
