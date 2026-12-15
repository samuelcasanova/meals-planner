import type { FastifyPluginAsyncZod } from '@fastify/type-provider-zod';
import { z } from 'zod';
import { GenerateWeekMenu } from '../../contexts/planning/application/GenerateWeekMenu.ts';
import { GetOpenWeekMenus } from '../../contexts/planning/application/GetOpenWeekMenus.ts';
import type { Clock } from '../../contexts/planning/domain/Clock.ts';
import type { MealCatalog } from '../../contexts/planning/domain/MealCatalog.ts';
import type { WeekMenuRepository } from '../../contexts/planning/domain/WeekMenuRepository.ts';
import { WeekNotNextError } from '../../contexts/planning/domain/WeekNotNextError.ts';
import { InvalidWeekError } from '../../contexts/shared-kernel/InvalidWeekError.ts';
import { openWeekMenusSchema, weekMenuErrorSchema, weekMenuSchema } from '../contracts/weekMenus.ts';

type WeekMenuErrorCode = z.infer<typeof weekMenuErrorSchema>['code'];

const domainErrors: [new (...args: never[]) => Error, 400 | 409, WeekMenuErrorCode][] = [
  [InvalidWeekError, 400, 'invalid-week'],
  [WeekNotNextError, 409, 'week-not-next'],
];

export const weekMenuRoutes: FastifyPluginAsyncZod<{
  menus: WeekMenuRepository;
  catalog: MealCatalog;
  clock: Clock;
  random: () => number;
}> = async (server, { menus, catalog, clock, random }) => {
  const getOpenWeekMenus = new GetOpenWeekMenus(menus, catalog, clock);
  const generateWeekMenu = new GenerateWeekMenu(menus, catalog, clock, random);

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
};
