import type { FastifyPluginAsyncZod } from '@fastify/type-provider-zod';
import { AddIngredient } from '../../contexts/catalog/application/AddIngredient.ts';
import { ListIngredients } from '../../contexts/catalog/application/ListIngredients.ts';
import { IngredientNameAlreadyInListError } from '../../contexts/catalog/domain/IngredientNameAlreadyInListError.ts';
import { IngredientNameRequiredError } from '../../contexts/catalog/domain/IngredientNameRequiredError.ts';
import type { IngredientRepository } from '../../contexts/catalog/domain/IngredientRepository.ts';
import {
  addIngredientSchema,
  ingredientErrorSchema,
  ingredientSchema,
  ingredientsSchema,
  type IngredientErrorCode,
} from '../contracts/ingredients.ts';

const domainErrors: [new (...args: never[]) => Error, 400 | 409, IngredientErrorCode][] = [
  [IngredientNameRequiredError, 400, 'ingredient-name-required'],
  [IngredientNameAlreadyInListError, 409, 'ingredient-name-already-in-list'],
];

export const ingredientRoutes: FastifyPluginAsyncZod<{ ingredients: IngredientRepository }> = async (
  server,
  { ingredients },
) => {
  const addIngredient = new AddIngredient(ingredients);
  const listIngredients = new ListIngredients(ingredients);

  server.setErrorHandler((error, _request, reply) => {
    const known = domainErrors.find(([type]) => error instanceof type);
    if (!known) return reply.send(error);

    const [, status, code] = known;
    return reply.code(status).send({ code, message: (error as Error).message });
  });

  server.get('/api/ingredients', { schema: { response: { 200: ingredientsSchema } } }, () => listIngredients.run());

  server.post(
    '/api/ingredients',
    { schema: { body: addIngredientSchema, response: { 201: ingredientSchema, 409: ingredientErrorSchema } } },
    async (request, reply) => reply.code(201).send(await addIngredient.run(request.body)),
  );
};
