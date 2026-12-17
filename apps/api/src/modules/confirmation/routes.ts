import { approvalDecisions, occurrenceStatuses } from '@app/domain';
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { requireGuardian } from '../../shared/actor';
import { errorResponseSchema } from '../../shared/http-error';
import { unwrap } from '../../shared/result';
import type { ConfirmationUseCases } from './use-cases/confirmation-use-cases';

const errors = { 403: errorResponseSchema, 404: errorResponseSchema, 409: errorResponseSchema };

export function confirmationRoutes(deps: {
  useCases: ConfirmationUseCases;
}): FastifyPluginAsyncZod {
  return async (app) => {
    app.post(
      '/approvals',
      {
        schema: {
          tags: ['confirmation'],
          summary: 'Aprova ou devolve uma ocorrência enviada (RN-28 a RN-31)',
          body: z.object({
            occurrenceId: z.uuid(),
            decision: z.enum(approvalDecisions),
            message: z.string().max(280).optional(),
          }),
          response: {
            200: z.object({
              occurrenceId: z.string(),
              status: z.enum(occurrenceStatuses),
              pointsCredited: z.number().int(),
              experienceGained: z.number().int(),
              balance: z.number().int(),
            }),
            400: errorResponseSchema,
            ...errors,
          },
        },
      },
      async (request) =>
        unwrap(await deps.useCases.decide(requireGuardian(request.actor), request.body)),
    );

    app.post(
      '/approvals/batch',
      {
        schema: {
          tags: ['confirmation'],
          summary: 'Aprova várias ocorrências; o resultado é informado por item (RN-28)',
          body: z.object({ occurrenceIds: z.array(z.uuid()).min(1).max(100) }),
          response: {
            200: z.object({
              results: z.array(
                z.object({
                  occurrenceId: z.string(),
                  outcome: z.enum(['APPROVED', 'RETURNED', 'ALREADY_HANDLED', 'FAILED']),
                  errorCode: z.string().optional(),
                }),
              ),
            }),
            403: errorResponseSchema,
          },
        },
      },
      async (request) => ({
        results: await deps.useCases.approveBatch(
          requireGuardian(request.actor),
          request.body.occurrenceIds,
        ),
      }),
    );

    app.get(
      '/approvals/history',
      {
        schema: {
          tags: ['confirmation'],
          summary: 'Histórico de aprovações com quem decidiu (RN-31)',
          querystring: z.object({
            childId: z.uuid().optional(),
            limit: z.coerce.number().int().min(1).max(200).default(50),
          }),
          response: {
            200: z.array(
              z.object({
                occurrenceId: z.string(),
                childId: z.string(),
                childNickname: z.string(),
                title: z.string(),
                guardianId: z.string().nullable(),
                guardianName: z.string().nullable(),
                decision: z.enum(approvalDecisions),
                message: z.string().nullable(),
                createdAt: z.string(),
              }),
            ),
            403: errorResponseSchema,
          },
        },
      },
      async (request) => deps.useCases.history(requireGuardian(request.actor), request.query),
    );
  };
}
