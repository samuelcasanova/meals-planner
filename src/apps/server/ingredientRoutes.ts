import type { FastifyPluginAsyncZod } from '@fastify/type-provider-zod';
import { z } from 'zod';
import { AddIngredient } from '../../contexts/catalog/application/AddIngredient.ts';
import { ListIngredients } from '../../contexts/catalog/application/ListIngredients.ts';
import { DeleteIngredient } from '../../contexts/catalog/application/DeleteIngredient.ts';
import { RenameIngredient } from '../../contexts/catalog/application/RenameIngredient.ts';
import { IngredientInUseError } from '../../contexts/catalog/domain/IngredientInUseError.ts';
import { IngredientNameAlreadyInListError } from '../../contexts/catalog/domain/IngredientNameAlreadyInListError.ts';
import { IngredientNameRequiredError } from '../../contexts/catalog/domain/IngredientNameRequiredError.ts';
import { IngredientNotFoundError } from '../../contexts/catalog/domain/IngredientNotFoundError.ts';
import type { IngredientRepository } from '../../contexts/catalog/domain/IngredientRepository.ts';
import type { MealRepository } from '../../contexts/catalog/domain/MealRepository.ts';
import {
  addIngredientSchema,
  ingredientErrorSchema,
  ingredientSchema,
  ingredientsSchema,
  renameIngredientSchema,
  type IngredientErrorCode,
} from '../contracts/ingredients.ts';

const domainErrors: [new (...args: never[]) => Error, 400 | 404 | 409, IngredientErrorCode][] = [
  [IngredientNameRequiredError, 400, 'ingredient-name-required'],
  [IngredientNameAlreadyInListError, 409, 'ingredient-name-already-in-list'],
  [IngredientNotFoundError, 404, 'ingredient-not-found'],
  [IngredientInUseError, 409, 'ingredient-in-use'],
];

export const ingredientRoutes: FastifyPluginAsyncZod<{
  ingredients: IngredientRepository;
  meals: MealRepository;
}> = async (server, { ingredients, meals }) => {
  const addIngredient = new AddIngredient(ingredients);
  const listIngredients = new ListIngredients(ingredients);
  const renameIngredient = new RenameIngredient(ingredients);
  const deleteIngredient = new DeleteIngredient(ingredients, meals);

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

  server.put(
    '/api/ingredients/:id',
    {
      schema: {
        params: z.object({ id: z.string() }),
        body: renameIngredientSchema,
        response: { 200: ingredientSchema, 404: ingredientErrorSchema, 409: ingredientErrorSchema },
      },
    },
    (request) => renameIngredient.run({ id: request.params.id, name: request.body.name }),
  );

  server.delete(
    '/api/ingredients/:id',
    {
      schema: {
        params: z.object({ id: z.string() }),
        response: { 204: z.null(), 404: ingredientErrorSchema, 409: ingredientErrorSchema },
      },
    },
    async (request, reply) => {
      await deleteIngredient.run(request.params);
      return reply.code(204).send(null);
    },
  );
};
