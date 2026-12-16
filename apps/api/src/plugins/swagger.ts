import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import type { FastifyInstance } from 'fastify';
import { jsonSchemaTransform } from 'fastify-type-provider-zod';

export const apiTags = [
  { name: 'health', description: 'Disponibilidade' },
  { name: 'account', description: 'PIN, pareamento, convites e exclusão da família' },
  { name: 'tasks', description: 'Ocorrências, tarefa guiada, Eu escolho e evidências' },
  { name: 'confirmation', description: 'Aprovação, devolução e histórico' },
  { name: 'gamification', description: 'Extrato de pontos e progresso' },
  { name: 'store', description: 'Trocas da loja' },
  { name: 'help', description: 'Pedidos de ajuda' },
  { name: 'alerts', description: 'Tokens de push' },
  { name: 'jobs', description: 'Tarefas agendadas' },
] as const;

export async function registerSwagger(
  app: FastifyInstance,
  options: { exposeUi: boolean },
): Promise<void> {
  await app.register(swagger, {
    openapi: {
      openapi: '3.1.0',
      info: {
        title: 'Tarefinhas API',
        description:
          'Comandos sensíveis da plataforma. Autentique com o JWT do Supabase (botão Authorize). ' +
          'No modo criança envie `X-Active-Child-Id`. Comandos aceitam `Idempotency-Key`.',
        version: '1.0.0',
      },
      tags: [...apiTags],
      components: {
        securitySchemes: {
          bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
          jobsSecret: { type: 'apiKey', in: 'header', name: 'x-jobs-secret' },
        },
      },
      security: [{ bearerAuth: [] }],
    },
    transform: jsonSchemaTransform,
  });

  if (options.exposeUi) {
    await app.register(swaggerUi, {
      routePrefix: '/docs',
      uiConfig: { persistAuthorization: true, docExpansion: 'list' },
    });
  }
}
