import type { FastifyPluginAsyncZod } from '@fastify/type-provider-zod';
import { ClearShoppingList } from '../../contexts/shopping/application/ClearShoppingList.ts';
import { GetShoppingList } from '../../contexts/shopping/application/GetShoppingList.ts';
import type { ShoppingCatalog } from '../../contexts/shopping/domain/ShoppingCatalog.ts';
import type { WeekNeedsRepository } from '../../contexts/shopping/domain/WeekNeedsRepository.ts';
import { z } from 'zod';
import { shoppingListSchema } from '../contracts/shoppingList.ts';

export const shoppingListRoutes: FastifyPluginAsyncZod<{
  needs: WeekNeedsRepository;
  catalog: ShoppingCatalog;
}> = async (server, { needs, catalog }) => {
  const getShoppingList = new GetShoppingList(needs, catalog);
  const clearShoppingList = new ClearShoppingList(needs);

  server.get('/api/shopping-list', { schema: { response: { 200: shoppingListSchema } } }, () => getShoppingList.run());

  server.post('/api/shopping-list/clear', { schema: { response: { 204: z.null() } } }, async (_request, reply) => {
    await clearShoppingList.run();
    return reply.code(204).send(null);
  });
};
