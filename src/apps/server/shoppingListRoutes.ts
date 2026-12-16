import type { FastifyPluginAsyncZod } from '@fastify/type-provider-zod';
import { GetShoppingList } from '../../contexts/shopping/application/GetShoppingList.ts';
import type { ShoppingCatalog } from '../../contexts/shopping/domain/ShoppingCatalog.ts';
import type { WeekNeedsRepository } from '../../contexts/shopping/domain/WeekNeedsRepository.ts';
import { shoppingListSchema } from '../contracts/shoppingList.ts';

export const shoppingListRoutes: FastifyPluginAsyncZod<{
  needs: WeekNeedsRepository;
  catalog: ShoppingCatalog;
}> = async (server, { needs, catalog }) => {
  const getShoppingList = new GetShoppingList(needs, catalog);

  server.get('/api/shopping-list', { schema: { response: { 200: shoppingListSchema } } }, () => getShoppingList.run());
};
