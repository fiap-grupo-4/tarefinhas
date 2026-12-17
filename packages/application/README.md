# @app/application

Camada de casos de uso e portas do Tarefinhas. Orquestra as regras de `@app/domain` através de interfaces (portas) que são implementadas por `@app/infrastructure` (Supabase + API) ou pelo backend em memória de `testing/`. **Depende apenas de `domain`**; os apps web e mobile consomem seus casos de uso sem conhecer o backend.

## Arquitetura

Clean Architecture: **use-cases → domain** e **portas → implementadas fora**. Os módulos seguem os mesmos nomes de `domain`:

```
src/
  <modulo>/
    ports.ts        (quando há portas específicas do módulo)
    use-cases.ts    orquestração, validação de entrada, erros de aplicação
    index.ts        API pública do módulo
  shared/
    app-error.ts    AppError e códigos
    ports.ts        Clock, IdGenerator, UnitOfWork e portas transversais
    use-case.ts     tipo base dos casos de uso
  testing/
    in-memory-backend.ts       implementação em memória de todas as portas
    in-memory-application.ts   createUseCases(ports) — monta os casos de uso
    sample-family.ts           createSampleFamily() — família de exemplo
    contracts/                 suítes de contrato reutilizáveis
    index.ts
```

### Conceitos

- **Portas**: interfaces de repositório, gateways de comando/HTTP, autenticação, storage e push. O caso de uso nunca conhece Supabase ou fetch.
- **`createUseCases(ports)`**: fábrica que recebe qualquer conjunto de portas e devolve o objeto `UseCases` com todos os casos de uso montados. É o ponto de injeção de dependência dos apps.
- **`InMemoryBackend`**: implementa todas as portas em memória com uma família seedada — permite rodar telas web/mobile e testes sem backend (história N-11).
- **Suítes de contrato** (`testing/contracts`): conjunto de asserções comportamentais que qualquer implementação de porta deve satisfazer. Rodam contra `InMemoryBackend` em `contracts.test.ts` e contra o Supabase real em `packages/infrastructure/src/contract.integration.test.ts`.

## Uso

```ts
import { createUseCases, InMemoryBackend, createSampleFamily } from '@app/application/testing';

const backend = new InMemoryBackend({ family: createSampleFamily() });
const useCases = createUseCases(backend.ports);

await useCases.tasks.startOccurrence({ occurrenceId });
```

Em produção, `packages/infrastructure` monta as mesmas portas sobre Supabase/API via `createInfrastructure`/`createRemotePorts`.

## Testes

Cada módulo tem `<modulo>.test.ts` cobrindo sucesso e erros de negócio contra o backend em memória (52 testes, cobertura ≥ 80%).

```sh
pnpm --filter @app/application test
pnpm --filter @app/application test:coverage
```
