import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { requireUser } from '../../shared/actor';
import { errorResponseSchema } from '../../shared/http-error';
import { unwrap } from '../../shared/result';
import type { AlertsUseCases } from './use-cases/alerts-use-cases';

export function alertsRoutes(deps: { useCases: AlertsUseCases }): FastifyPluginAsyncZod {
  return async (app) => {
    app.post(
      '/push-tokens',
      {
        schema: {
          tags: ['alerts'],
          summary: 'Registra o token de push do aparelho (RN-49, RN-50)',
          body: z.object({
            token: z.string().min(10).max(255),
            platform: z.enum(['ios', 'android', 'web']),
          }),
          response: { 204: z.null(), 403: errorResponseSchema },
        },
      },
      async (request, reply) => {
        unwrap(await deps.useCases.registerPushToken(requireUser(request.actor), request.body));
        return reply.status(204).send(null);
      },
    );
  };
}
