import Fastify, { type FastifyInstance } from 'fastify';
import {
  hasZodFastifySchemaValidationErrors,
  isResponseSerializationError,
  serializerCompiler,
  validatorCompiler,
} from 'fastify-type-provider-zod';
import { healthRoutes } from './modules/health';
import { ApiError, type ErrorResponse } from './shared/http-error';

export async function buildServer(): Promise<FastifyInstance> {
  const app = Fastify({
    logger: {
      level: process.env.LOG_LEVEL ?? 'info',
      redact: ['req.headers.authorization', 'req.headers.cookie', 'body.pin', 'body.pairingCode'],
    },
  });

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  app.setNotFoundHandler(async (_request, reply) => {
    const body: ErrorResponse = { code: 'NOT_FOUND', message: 'Route not found' };
    return reply.status(404).send(body);
  });

  app.setErrorHandler(async (error, request, reply) => {
    if (hasZodFastifySchemaValidationErrors(error)) {
      return reply.status(400).send({
        code: 'VALIDATION_ERROR',
        message: 'Request validation failed',
        details: error.validation.map((issue) => ({
          path: issue.instancePath,
          message: issue.message,
        })),
      } satisfies ErrorResponse);
    }

    if (error instanceof ApiError) {
      return reply.status(error.statusCode).send({
        code: error.code,
        message: error.message,
        ...(error.details === undefined ? {} : { details: error.details }),
      } satisfies ErrorResponse);
    }

    if (isResponseSerializationError(error)) {
      request.log.error({ err: error, requestId: request.id }, 'Response serialization failed');
    } else {
      request.log.error({ err: error, requestId: request.id }, 'Request failed');
    }

    return reply.status(500).send({
      code: 'INTERNAL_ERROR',
      message: 'An unexpected error occurred',
    } satisfies ErrorResponse);
  });

  await app.register(healthRoutes);
  return app;
}
