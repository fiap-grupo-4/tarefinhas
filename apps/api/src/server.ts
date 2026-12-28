import rateLimit from '@fastify/rate-limit';
import Fastify, { type FastifyInstance } from 'fastify';
import {
  hasZodFastifySchemaValidationErrors,
  isResponseSerializationError,
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from 'fastify-type-provider-zod';
import type { Application } from './application';
import { accountRoutes } from './modules/account';
import { alertsRoutes } from './modules/alerts';
import { confirmationRoutes } from './modules/confirmation';
import { gamificationRoutes } from './modules/gamification';
import { healthRoutes } from './modules/health';
import { helpRoutes } from './modules/help';
import { jobsRoutes } from './modules/jobs';
import { storeRoutes } from './modules/store';
import { tasksRoutes } from './modules/tasks';
import { registerAuth } from './plugins/auth';
import { registerCors } from './plugins/cors';
import { registerIdempotency } from './plugins/idempotency';
import { registerSwagger } from './plugins/swagger';
import { isDomainError, toApiError } from './shared/domain-error-mapper';
import { apiDocsEnabled, type Env } from './shared/env';
import { ApiError, type ErrorResponse } from './shared/http-error';

export interface ServerOptions {
  env: Env;
  application: Application;
}

export async function buildServer({ env, application }: ServerOptions): Promise<FastifyInstance> {
  const app = Fastify({
    logger: {
      level: env.LOG_LEVEL,
      redact: [
        'req.headers.authorization',
        'req.headers.cookie',
        'req.headers["x-jobs-secret"]',
        'body.pin',
        'body.code',
      ],
    },
  }).withTypeProvider<ZodTypeProvider>();

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  registerCors(app, env);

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

    const apiError = isDomainError(error) ? toApiError(error) : error;
    if (apiError instanceof ApiError) {
      return reply.status(apiError.statusCode).send({
        code: apiError.code,
        message: apiError.message,
        ...(apiError.details === undefined ? {} : { details: apiError.details }),
      } satisfies ErrorResponse);
    }

    const statusCode = (error as { statusCode?: number }).statusCode;
    if (statusCode === 429) {
      return reply
        .status(429)
        .send({ code: 'RATE_LIMITED', message: 'Too many requests' } satisfies ErrorResponse);
    }
    if (statusCode !== undefined && statusCode >= 400 && statusCode < 500) {
      return reply.status(statusCode).send({
        code: 'VALIDATION_ERROR',
        message: 'Request could not be processed',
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

  await registerSwagger(app, { exposeUi: apiDocsEnabled(env) });
  await app.register(rateLimit, {
    max: 120,
    timeWindow: '1 minute',
    errorResponseBuilder: (_request, context) => ({
      statusCode: 429,
      code: 'RATE_LIMITED',
      message: `Too many requests, retry in ${context.after}`,
    }),
  });
  registerAuth(app, { verifier: application.verifier, resolver: application.resolver });
  registerIdempotency(app, application.idempotency);

  const { useCases } = application;
  await app.register(healthRoutes);
  await app.register(accountRoutes({ useCases: useCases.account }));
  await app.register(tasksRoutes({ useCases: useCases.tasks }));
  await app.register(confirmationRoutes({ useCases: useCases.confirmation }));
  await app.register(
    gamificationRoutes({
      useCases: useCases.gamification,
      isChildOfFamily: application.resolver.isChildOfFamily,
    }),
  );
  await app.register(storeRoutes({ useCases: useCases.store }));
  await app.register(helpRoutes({ useCases: useCases.help }));
  await app.register(alertsRoutes({ useCases: useCases.alerts }));
  await app.register(jobsRoutes({ useCases: useCases.jobs, secret: application.jobsSecret }));
  return app;
}
