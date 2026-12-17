# @app/config

Tooling compartilhado do monorepo: presets de ESLint, config de Vitest e o teste de arquitetura que valida as fronteiras entre pacotes. Não é código de produto — é a base de qualidade consumida por todos os workspaces.

## Arquitetura

```
eslint/
  base.js              regras comuns TS/ESLint + Prettier
  node.js              preset da API (Node)
  next.js              preset da web (Next.js)
  expo.js              preset do mobile (Expo/RN + a11y)
  package.js           createPackageConfig() para pacotes internos
  internal-modules.js  regra internal-module-boundaries
  modules.js           helpers de módulos
architecture.test.js   teste que verifica as fronteiras de dependência
vitest.ts / vitest.config.ts  preset de testes
```

### `createPackageConfig({ name, allow, internalModules })`

Gera o flat config de cada pacote:

- **`no-restricted-imports`**: monta a matriz de dependências permitidas — `domain` não importa nada, `application` só `domain`, `infrastructure` só `application`+`domain`, pacotes nunca importam apps.
- **`internal-modules/internal-module-boundaries`** (opt-out via `internalModules: false`): dentro de pacotes organizados em módulos de negócio, um módulo só importa outro pelo seu `index.ts` — imports profundos (`../tasks/recurrence`) são erro. Ligado em domain, application, infrastructure, i18n; desligado em ui-web/ui-native, que usam layout por componente.
- O diretório `shared/` é transversal e sempre importável.

### `architecture.test.js`

Suíte Vitest que verifica de fato as fronteiras — tenta compilar imports proibidos (ex.: `domain` importando outro pacote) e garante que falham.

## Uso

```js
// packages/<pkg>/eslint.config.js
import { createPackageConfig } from '@app/config/eslint/package';

export default createPackageConfig({ name: 'application', allow: ['domain'] });
```

## Testes

```sh
pnpm --filter @app/config test
```
