import { redemptionStatuses } from '@app/domain';
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { activeChildHeaders, requireChild, requireGuardian } from '../../shared/actor';
import { errorResponseSchema } from '../../shared/http-error';
import { unwrap } from '../../shared/result';
import type { StoreUseCases } from './use-cases/store-use-cases';

const redemptionSchema = z.object({
  redemptionId: z.string(),
  status: z.enum(redemptionStatuses),
  balance: z.number().int(),
});
const redemptionParams = z.object({ redemptionId: z.uuid() });
const errors = {
  403: errorResponseSchema,
  404: errorResponseSchema,
  409: errorResponseSchema,
  422: errorResponseSchema,
};

export function storeRoutes(deps: { useCases: StoreUseCases }): FastifyPluginAsyncZod {
  return async (app) => {
    app.post(
      '/redemptions',
      {
        schema: {
          headers: activeChildHeaders,
          tags: ['store'],
          summary: 'Solicita a troca e debita os pontos (RN-39)',
          body: z.object({ rewardId: z.uuid() }),
          response: { 201: redemptionSchema, ...errors },
        },
      },
      async (request, reply) => {
        const result = unwrap(
          await deps.useCases.requestRedemption(requireChild(request.actor), request.body.rewardId),
        );
        return reply.status(201).send(result);
      },
    );

    app.post(
      '/redemptions/:redemptionId/deliver',
      {
        schema: {
          tags: ['store'],
          summary: 'Marca a troca como entregue (RN-40)',
          params: redemptionParams,
          response: { 200: redemptionSchema, ...errors },
        },
      },
      async (request) =>
        unwrap(
          await deps.useCases.deliver(requireGuardian(request.actor), request.params.redemptionId),
        ),
    );

    app.post(
      '/redemptions/:redemptionId/cancel',
      {
        schema: {
          tags: ['store'],
          summary: 'Cancela a troca e estorna os pontos (RN-40)',
          params: redemptionParams,
          response: { 200: redemptionSchema, ...errors },
        },
      },
      async (request) =>
        unwrap(
          await deps.useCases.cancel(requireGuardian(request.actor), request.params.redemptionId),
        ),
    );
  };
}
