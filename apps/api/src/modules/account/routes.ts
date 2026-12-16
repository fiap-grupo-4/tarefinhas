import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { requireGuardian, requireUser } from '../../shared/actor';
import { errorResponseSchema } from '../../shared/http-error';
import { unwrap } from '../../shared/result';
import type { AccountUseCases } from './use-cases/account-use-cases';

const pinSchema = z.object({ pin: z.string().regex(/^\d{4}$/) });
const sensitiveRateLimit = { rateLimit: { max: 10, timeWindow: '1 minute' } };
const errors = {
  400: errorResponseSchema,
  403: errorResponseSchema,
  404: errorResponseSchema,
  409: errorResponseSchema,
  422: errorResponseSchema,
  429: errorResponseSchema,
};

export function accountRoutes(deps: { useCases: AccountUseCases }): FastifyPluginAsyncZod {
  return async (app) => {
    app.put(
      '/guardian-pin',
      {
        schema: {
          tags: ['account'],
          summary: 'Define ou troca o PIN de 4 dígitos da família (RN-07)',
          body: pinSchema,
          response: { 204: z.null(), ...errors },
        },
      },
      async (request, reply) => {
        unwrap(
          await deps.useCases.setGuardianPin(requireGuardian(request.actor), request.body.pin),
        );
        return reply.status(204).send(null);
      },
    );

    app.post(
      '/guardian-pin/verify',
      {
        config: sensitiveRateLimit,
        schema: {
          tags: ['account'],
          summary: 'Valida o PIN para sair do modo criança (RN-07)',
          body: pinSchema,
          response: { 200: z.object({ valid: z.literal(true) }), ...errors },
        },
      },
      async (request) => {
        unwrap(await deps.useCases.verifyPin(requireGuardian(request.actor), request.body.pin));
        return { valid: true as const };
      },
    );

    app.post(
      '/children/:childId/pairing-codes',
      {
        schema: {
          tags: ['account'],
          summary: 'Gera código de pareamento de 6 dígitos válido por 10 minutos (RN-06)',
          params: z.object({ childId: z.uuid() }),
          response: { 201: z.object({ code: z.string(), expiresAt: z.string() }), ...errors },
        },
      },
      async (request, reply) => {
        const result = unwrap(
          await deps.useCases.createPairingCode(
            requireGuardian(request.actor),
            request.params.childId,
          ),
        );
        return reply.status(201).send(result);
      },
    );

    app.post(
      '/pairing/redeem',
      {
        config: sensitiveRateLimit,
        schema: {
          tags: ['account'],
          summary: 'Vincula a sessão anônima do dispositivo à criança (RN-06)',
          body: z.object({ code: z.string().min(1).max(12) }),
          response: {
            200: z.object({
              childId: z.string(),
              familyId: z.string(),
              nickname: z.string(),
              avatar: z.string(),
            }),
            ...errors,
          },
        },
      },
      async (request) =>
        unwrap(
          await deps.useCases.redeemPairingCode(requireUser(request.actor), request.body.code),
        ),
    );

    app.delete(
      '/child-devices/:deviceId',
      {
        schema: {
          tags: ['account'],
          summary: 'Revoga um dispositivo pareado',
          params: z.object({ deviceId: z.uuid() }),
          response: { 204: z.null(), ...errors },
        },
      },
      async (request, reply) => {
        unwrap(
          await deps.useCases.revokeDevice(requireGuardian(request.actor), request.params.deviceId),
        );
        return reply.status(204).send(null);
      },
    );

    app.post(
      '/invites',
      {
        schema: {
          tags: ['account'],
          summary: 'Cria convite de uso único válido por 7 dias (RN-04)',
          body: z.object({ email: z.email().optional() }).default({}),
          response: {
            201: z.object({
              id: z.string(),
              token: z.string(),
              url: z.string(),
              expiresAt: z.string(),
            }),
            ...errors,
          },
        },
      },
      async (request, reply) => {
        const invite = unwrap(
          await deps.useCases.createInvite(requireGuardian(request.actor), request.body.email),
        );
        return reply.status(201).send(invite);
      },
    );

    app.get(
      '/invites',
      {
        schema: {
          tags: ['account'],
          summary: 'Lista os convites da família',
          response: {
            200: z.array(
              z.object({
                id: z.string(),
                email: z.string().optional(),
                status: z.enum(['PENDING', 'ACCEPTED', 'CANCELLED', 'EXPIRED']),
                expiresAt: z.string(),
                createdAt: z.string(),
              }),
            ),
            403: errorResponseSchema,
          },
        },
      },
      async (request) => deps.useCases.listInvites(requireGuardian(request.actor)),
    );

    app.post(
      '/invites/:inviteId/cancel',
      {
        schema: {
          tags: ['account'],
          summary: 'Cancela um convite antes do aceite (RN-04)',
          params: z.object({ inviteId: z.uuid() }),
          response: { 204: z.null(), ...errors },
        },
      },
      async (request, reply) => {
        unwrap(
          await deps.useCases.cancelInvite(requireGuardian(request.actor), request.params.inviteId),
        );
        return reply.status(204).send(null);
      },
    );

    app.post(
      '/invites/:token/accept',
      {
        config: sensitiveRateLimit,
        schema: {
          tags: ['account'],
          summary: 'Aceita o convite e entra na família com as mesmas permissões (RN-03)',
          params: z.object({ token: z.string().min(16).max(128) }),
          body: z.object({ displayName: z.string().trim().min(1).max(60) }),
          response: { 200: z.object({ familyId: z.string(), guardianId: z.string() }), ...errors },
        },
      },
      async (request) =>
        unwrap(
          await deps.useCases.acceptInvite(
            requireUser(request.actor),
            request.params.token,
            request.body.displayName,
          ),
        ),
    );

    app.delete(
      '/family',
      {
        config: sensitiveRateLimit,
        schema: {
          tags: ['account'],
          summary: 'Exclui a família, os dados e os arquivos (RNF-24)',
          body: pinSchema,
          response: { 204: z.null(), ...errors },
        },
      },
      async (request, reply) => {
        unwrap(await deps.useCases.deleteFamily(requireGuardian(request.actor), request.body.pin));
        return reply.status(204).send(null);
      },
    );
  };
}
