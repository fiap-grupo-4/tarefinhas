import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { requireChildAccess, type ChildMembershipCheck } from '../../shared/actor';
import { errorResponseSchema } from '../../shared/http-error';
import type { GamificationUseCases } from './use-cases/gamification-use-cases';

const childParams = z.object({ childId: z.uuid() });

export const pointsStatementSchema = z.object({
  balance: z.number().int(),
  entries: z.array(
    z.object({
      amount: z.number().int(),
      reason: z.string(),
      referenceId: z.string(),
      createdAt: z.string(),
    }),
  ),
});

export const progressSchema = z.object({
  balance: z.number().int(),
  skills: z.array(
    z.object({
      skillCode: z.string(),
      skillName: z.string(),
      experience: z.number().int(),
      level: z.string(),
      nextLevel: z.string().optional(),
      experienceToNextLevel: z.number().int().optional(),
    }),
  ),
  achievements: z.array(z.string()),
});

export function gamificationRoutes(deps: {
  useCases: GamificationUseCases;
  isChildOfFamily: ChildMembershipCheck;
}): FastifyPluginAsyncZod {
  return async (app) => {
    app.get(
      '/children/:childId/points-statement',
      {
        schema: {
          tags: ['gamification'],
          summary: 'Extrato e saldo de pontos da criança',
          params: childParams,
          querystring: z.object({ limit: z.coerce.number().int().min(1).max(200).default(50) }),
          response: { 200: pointsStatementSchema, 403: errorResponseSchema },
        },
      },
      async (request) => {
        await requireChildAccess(request.actor, request.params.childId, deps.isChildOfFamily);
        return deps.useCases.pointsStatement(request.params.childId, request.query.limit);
      },
    );

    app.get(
      '/children/:childId/progress',
      {
        schema: {
          tags: ['gamification'],
          summary: 'Pontos, habilidades e conquistas (sem ranking)',
          params: childParams,
          response: { 200: progressSchema, 403: errorResponseSchema },
        },
      },
      async (request) => {
        await requireChildAccess(request.actor, request.params.childId, deps.isChildOfFamily);
        return deps.useCases.progress(request.params.childId);
      },
    );
  };
}
