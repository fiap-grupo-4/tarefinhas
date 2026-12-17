import { helpAnswers, helpRequestStatuses } from '@app/domain';
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { activeChildHeaders, requireChild, requireGuardian } from '../../shared/actor';
import { errorResponseSchema } from '../../shared/http-error';
import { unwrap } from '../../shared/result';
import type { HelpUseCases } from './use-cases/help-use-cases';

const helpRequestSchema = z.object({
  helpRequestId: z.string(),
  status: z.enum(helpRequestStatuses),
});
const errors = {
  403: errorResponseSchema,
  404: errorResponseSchema,
  409: errorResponseSchema,
  422: errorResponseSchema,
};

export function helpRoutes(deps: { useCases: HelpUseCases }): FastifyPluginAsyncZod {
  return async (app) => {
    app.post(
      '/occurrences/:occurrenceId/help',
      {
        schema: {
          headers: activeChildHeaders,
          tags: ['help'],
          summary: 'Abre um pedido de ajuda e avisa todos os responsáveis (RN-42 a RN-45)',
          params: z.object({ occurrenceId: z.uuid() }),
          response: { 201: helpRequestSchema, ...errors },
        },
      },
      async (request, reply) => {
        const result = unwrap(
          await deps.useCases.requestHelp(requireChild(request.actor), request.params.occurrenceId),
        );
        return reply.status(201).send(result);
      },
    );

    app.post(
      '/help-requests/:helpRequestId/answer',
      {
        schema: {
          tags: ['help'],
          summary: 'Responde "estou indo" ou "resolvido" (RN-43)',
          params: z.object({ helpRequestId: z.uuid() }),
          body: z.object({ answer: z.enum(helpAnswers) }),
          response: { 200: helpRequestSchema, ...errors },
        },
      },
      async (request) =>
        unwrap(
          await deps.useCases.answer(
            requireGuardian(request.actor),
            request.params.helpRequestId,
            request.body.answer,
          ),
        ),
    );
  };
}
