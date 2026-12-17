import type { FastifyRequest } from 'fastify';
import { constantTimeEqual } from '../shared/crypto';
import { ApiError } from '../shared/http-error';

export const JOBS_SECRET_HEADER = 'x-jobs-secret';

export function createJobsGuard(secret: string | undefined) {
  return async (request: FastifyRequest): Promise<void> => {
    const provided = request.headers[JOBS_SECRET_HEADER];
    if (!secret || typeof provided !== 'string' || !constantTimeEqual(provided, secret)) {
      throw ApiError.unauthorized('A valid scheduler secret is required');
    }
  };
}
