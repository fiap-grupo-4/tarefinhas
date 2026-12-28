import { occurrenceStatuses, periods } from '@app/domain';
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { activeChildHeaders, requireChild, requireGuardian } from '../../shared/actor';
import { errorResponseSchema } from '../../shared/http-error';
import { unwrap } from '../../shared/result';
import { evidenceExtensions } from './evidence-path';
import type { TasksUseCases } from './use-cases/tasks-use-cases';

const occurrenceParams = z.object({ occurrenceId: z.uuid() });
const occurrenceStateSchema = z.object({
  id: z.string(),
  status: z.enum(occurrenceStatuses),
  currentStep: z.number().int(),
});
const errors = {
  403: errorResponseSchema,
  404: errorResponseSchema,
  409: errorResponseSchema,
  422: errorResponseSchema,
};

export function tasksRoutes(deps: { useCases: TasksUseCases }): FastifyPluginAsyncZod {
  return async (app) => {
    app.post(
      '/occurrences/:occurrenceId/start',
      {
        schema: {
          headers: activeChildHeaders,
          tags: ['tasks'],
          summary: 'Inicia a ocorrência (RN-16)',
          params: occurrenceParams,
          response: { 200: occurrenceStateSchema, ...errors },
        },
      },
      async (request) =>
        unwrap(
          await deps.useCases.startOccurrence(
            requireChild(request.actor),
            request.params.occurrenceId,
          ),
        ),
    );

    app.post(
      '/occurrences/:occurrenceId/steps/:position/complete',
      {
        schema: {
          headers: activeChildHeaders,
          tags: ['tasks'],
          summary: 'Conclui a próxima etapa da tarefa guiada (RN-19)',
          params: occurrenceParams.extend({ position: z.coerce.number().int().positive() }),
          response: { 200: occurrenceStateSchema, ...errors },
        },
      },
      async (request) =>
        unwrap(
          await deps.useCases.completeStep(
            requireChild(request.actor),
            request.params.occurrenceId,
            request.params.position,
          ),
        ),
    );

    app.post(
      '/occurrences/:occurrenceId/submit',
      {
        schema: {
          headers: activeChildHeaders,
          tags: ['tasks'],
          summary: 'Envia a ocorrência; aprova direto no nível Confiança (RN-25 a RN-27)',
          params: occurrenceParams,
          body: z.object({ evidencePath: z.string().min(1).optional() }).default({}),
          response: {
            200: occurrenceStateSchema.extend({
              pointsCredited: z.number().int(),
              experienceGained: z.number().int(),
              balance: z.number().int(),
            }),
            ...errors,
          },
        },
      },
      async (request) =>
        unwrap(
          await deps.useCases.submitOccurrence(
            requireChild(request.actor),
            request.params.occurrenceId,
            {
              evidencePath: request.body.evidencePath,
            },
          ),
        ),
    );

    app.post(
      '/occurrences/reorder',
      {
        schema: {
          headers: activeChildHeaders,
          tags: ['tasks'],
          summary: 'Reordena tarefas de ordem livre do período (RN-22)',
          body: z.object({
            day: z.iso.date(),
            period: z.enum(periods),
            orderedIds: z.array(z.uuid()).min(1).max(20),
          }),
          response: {
            200: z.array(z.object({ id: z.string(), position: z.number().int() })),
            ...errors,
          },
        },
      },
      async (request) =>
        unwrap(await deps.useCases.reorder(requireChild(request.actor), request.body)),
    );

    app.post(
      '/choice-groups/:choiceGroupId/choose',
      {
        schema: {
          headers: activeChildHeaders,
          tags: ['tasks'],
          summary: 'Registra ou troca a escolha do dia (RN-23, RN-24)',
          params: z.object({ choiceGroupId: z.uuid() }),
          body: z.object({ day: z.iso.date(), taskId: z.uuid() }),
          response: {
            200: z.object({ chosenTaskId: z.string(), occurrenceId: z.string() }),
            ...errors,
          },
        },
      },
      async (request) =>
        unwrap(
          await deps.useCases.choose(
            requireChild(request.actor),
            request.params.choiceGroupId,
            request.body,
          ),
        ),
    );

    app.post(
      '/tasks/:taskId/sync-occurrences',
      {
        schema: {
          tags: ['tasks'],
          summary:
            'Gera e ajusta ocorrências após criar, editar ou arquivar uma tarefa (RN-12 a RN-14)',
          params: z.object({ taskId: z.uuid() }),
          response: {
            200: z.object({
              created: z.number().int(),
              updated: z.number().int(),
              removed: z.number().int(),
            }),
            ...errors,
          },
        },
      },
      async (request) =>
        unwrap(
          await deps.useCases.syncTaskOccurrences(
            requireGuardian(request.actor),
            request.params.taskId,
          ),
        ),
    );

    app.post(
      '/evidence/upload-url',
      {
        schema: {
          headers: activeChildHeaders,
          tags: ['tasks'],
          summary: 'URL assinada para enviar a foto de evidência (RN-25)',
          body: z.object({
            occurrenceId: z.uuid(),
            extension: z.enum(evidenceExtensions).default('jpg'),
          }),
          response: {
            200: z.object({ path: z.string(), signedUrl: z.string(), token: z.string() }),
            ...errors,
          },
        },
      },
      async (request) =>
        unwrap(
          await deps.useCases.createEvidenceUploadUrl(
            requireChild(request.actor),
            request.body.occurrenceId,
            request.body.extension,
          ),
        ),
    );
  };
}
