import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { createJobsGuard } from '../../plugins/jobs-auth';
import { errorResponseSchema } from '../../shared/http-error';
import type { JobsUseCases } from './use-cases/jobs-use-cases';

export function jobsRoutes(deps: {
  useCases: JobsUseCases;
  secret: string | undefined;
}): FastifyPluginAsyncZod {
  return async (app) => {
    const onRequest = createJobsGuard(deps.secret);
    const common = { tags: ['jobs'], security: [{ jobsSecret: [] }] };

    app.post(
      '/jobs/generate-occurrences',
      {
        onRequest,
        schema: {
          ...common,
          summary: 'Gera ocorrências da semana corrente e da seguinte (RN-12); idempotente',
          response: {
            200: z.object({ families: z.number().int(), created: z.number().int() }),
            401: errorResponseSchema,
          },
        },
      },
      async () => deps.useCases.generateOccurrences(),
    );

    app.post(
      '/jobs/close-day',
      {
        onRequest,
        schema: {
          ...common,
          summary:
            'Marca não realizadas (RN-17), oculta opções não escolhidas e limpa evidências antigas',
          response: {
            200: z.object({
              families: z.number().int(),
              notDone: z.number().int(),
              hidden: z.number().int(),
              evidenceRemoved: z.number().int(),
            }),
            401: errorResponseSchema,
          },
        },
      },
      async () => deps.useCases.closeDay(),
    );

    app.post(
      '/jobs/daily-digest',
      {
        onRequest,
        schema: {
          ...common,
          summary: 'Envia o resumo diário a quem escolheu esta hora (RN-49)',
          response: {
            200: z.object({ evaluated: z.number().int(), sent: z.number().int() }),
            401: errorResponseSchema,
          },
        },
      },
      async () => deps.useCases.dailyDigest(),
    );
  };
}
