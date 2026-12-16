# @app/infrastructure

Adaptadores de saída do Tarefinhas: implementa as portas de `@app/application` contra o Supabase (leituras, CRUD e Realtime sob RLS) e contra a API Fastify (comandos sensíveis). É o pacote que conecta os casos de uso ao backend real.

## Arquitetura

Dois canais, seguindo a decisão arquitetural do doc 07:

- **Supabase (`supabase-js`)**: leituras e CRUD simples direto no PostgREST/Realtime. O RLS garante o isolamento por família — o adaptador não repete regra de autorização.
- **API tipada (`openapi-fetch`)**: comandos sensíveis (aprovações, pontos, pareamento, PIN, exclusão) vão para `apps/api` com JWT, `Idempotency-Key` e `X-Active-Child-Id` quando o modo criança está ativo.

```
src/
  supabase/
    client.ts           createSupabaseClient (auth, persistência de sessão, storage)
    errors.ts           remoteError — converte erros PostgREST/HTTP em AppError
  api-client/
    openapi.json        contrato exportado da API
    schema.d.ts         tipos gerados por openapi-typescript (generate:api-client)
    client.ts           createApiClient — fetch tipado com JWT e idempotência
  <modulo>/
    *-repository.ts     leituras/CRUD via Supabase
    *-gateway.ts        comandos via API
    index.ts
  contract.integration.test.ts
  database.types.ts     tipos do banco gerados pelo Supabase CLI (db:types)
```

### Detalhes relevantes

- **Grants de coluna**: tabelas como `task` e `reward` permitem `UPDATE` apenas em colunas específicas — os `save()` fazem update de colunas concedidas, nunca upsert.
- **`preferences`**: só aceita `UPDATE`; a linha é criada pelo trigger `create_default_preferences`.
- **`time` do Postgres** retorna `HH:MM:SS`; `scheduledTime` é truncado para `HH:MM` para casar com o formato do domínio.
- **Realtime**: `family-events-channel` inscreve mudanças das tabelas da família e alimenta o dashboard/notificações.

## Uso

```ts
import { createInfrastructure } from '@app/infrastructure';

const { supabase, ports, useCases } = createInfrastructure({
  supabaseUrl,
  supabasePublishableKey,
  apiUrl,
  storage, // AsyncStorage no mobile; localStorage implícito na web
});
```

`createRemotePorts` monta só as portas; `createSupabaseClient` e `createApiClient` também são exportados para usos pontuais (login, realtime).

## Testes

```sh
pnpm --filter @app/infrastructure test
pnpm --filter @app/infrastructure test:integration   # requer Supabase local
pnpm --filter @app/infrastructure generate:api-client
```

`test:integration` roda as suítes de contrato de `@app/application/testing` contra o Supabase local autenticado como a responsável do seed (`ana@demo.dev` / `demo1234`) — exige `pnpm db:start` + `pnpm db:reset`. O CI também verifica que `openapi.json`/`schema.d.ts` estão em dia com a API.
