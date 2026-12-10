import type { FastifyPluginAsyncZod } from '@fastify/type-provider-zod';
import { AddMeal } from '../../contexts/catalog/application/AddMeal.ts';
import { ListMeals } from '../../contexts/catalog/application/ListMeals.ts';
import { InvalidCategoryError } from '../../contexts/catalog/domain/InvalidCategoryError.ts';
import { MealNameAlreadyInCatalogError } from '../../contexts/catalog/domain/MealNameAlreadyInCatalogError.ts';
import { MealNameRequiredError } from '../../contexts/catalog/domain/MealNameRequiredError.ts';
import type { MealRepository } from '../../contexts/catalog/domain/MealRepository.ts';
import { addMealSchema, mealErrorSchema, mealSchema, mealsSchema, type MealErrorCode } from '../contracts/meals.ts';

const domainErrors: [new (...args: never[]) => Error, 400 | 409, MealErrorCode][] = [
  [MealNameRequiredError, 400, 'meal-name-required'],
  [InvalidCategoryError, 400, 'invalid-category'],
  [MealNameAlreadyInCatalogError, 409, 'meal-name-already-in-catalog'],
];

export const mealRoutes: FastifyPluginAsyncZod<{ meals: MealRepository }> = async (server, { meals }) => {
  const addMeal = new AddMeal(meals);
  const listMeals = new ListMeals(meals);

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
};
