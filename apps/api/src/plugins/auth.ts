import type { FastifyInstance } from 'fastify';
import { createRemoteJWKSet, decodeProtectedHeader, jwtVerify, type JWTPayload } from 'jose';
import type { Actor } from '../shared/actor';
import { ApiError } from '../shared/http-error';

declare module 'fastify' {
  interface FastifyRequest {
    actor?: Actor;
  }
}

export interface VerifiedToken {
  userId: string;
  isAnonymous: boolean;
}

export interface TokenVerifier {
  verify(token: string): Promise<VerifiedToken>;
}

export interface ActorResolver {
  resolve(token: VerifiedToken): Promise<Actor>;
  isChildOfFamily(childId: string, familyId: string): Promise<boolean>;
}

export const ACTIVE_CHILD_HEADER = 'x-active-child-id';

function toVerifiedToken(payload: JWTPayload): VerifiedToken {
  if (typeof payload.sub !== 'string' || payload.role !== 'authenticated') {
    throw ApiError.unauthorized('Invalid session token');
  }
  return { userId: payload.sub, isAnonymous: payload.is_anonymous === true };
}

export function createSupabaseTokenVerifier(options: {
  supabaseUrl?: string | undefined;
  jwtSecret?: string | undefined;
}): TokenVerifier {
  const jwks = options.supabaseUrl
    ? createRemoteJWKSet(new URL('/auth/v1/.well-known/jwks.json', options.supabaseUrl))
    : undefined;
  const secret = options.jwtSecret ? new TextEncoder().encode(options.jwtSecret) : undefined;

  return {
    async verify(token) {
      try {
        const { alg } = decodeProtectedHeader(token);
        if (alg === 'HS256' && secret) {
          return toVerifiedToken(
            (await jwtVerify(token, secret, { algorithms: ['HS256'] })).payload,
          );
        }
        if (jwks) return toVerifiedToken((await jwtVerify(token, jwks)).payload);
      } catch (error) {
        if (error instanceof ApiError) throw error;
      }
      throw ApiError.unauthorized('Invalid session token');
    },
  };
}

export function registerAuth(
  app: FastifyInstance,
  deps: { verifier: TokenVerifier; resolver: ActorResolver },
): void {
  app.decorateRequest('actor', undefined);

  app.addHook('onRequest', async (request) => {
    const header = request.headers.authorization;
    if (!header) return;
    const [scheme, token] = header.split(' ');
    if (scheme?.toLowerCase() !== 'bearer' || !token) throw ApiError.unauthorized();

    const actor = await deps.resolver.resolve(await deps.verifier.verify(token));
    const activeChildId = request.headers[ACTIVE_CHILD_HEADER];
    if (typeof activeChildId === 'string' && activeChildId.length > 0) {
      if (
        actor.role !== 'GUARDIAN' ||
        !(await deps.resolver.isChildOfFamily(activeChildId, actor.familyId))
      ) {
        throw ApiError.forbidden('The active child does not belong to this family');
      }
      request.actor = { ...actor, activeChildId };
      return;
    }
    request.actor = actor;
  });
}
