import type { FastifyBaseLogger } from 'fastify';
import { createProductionApplication } from './application';
import { buildServer } from './server';
import { loadEnv } from './shared/env';

const env = loadEnv();
const log: { current?: FastifyBaseLogger } = {};
const { application, close } = createProductionApplication(env, (error, context) =>
  log.current?.error({ err: error, context }, 'Background task failed'),
);
const app = await buildServer({ env, application });
log.current = app.log;
app.addHook('onClose', close);

try {
  await app.listen({ host: env.API_HOST, port: env.API_PORT });
} catch (error) {
  app.log.error(error);
  process.exit(1);
}
