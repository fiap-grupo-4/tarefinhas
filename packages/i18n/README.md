# @app/i18n

Central de textos pt-BR do Tarefinhas. Toda string de interface (web, mobile e mensagens de erro da API) vem daqui — os módulos nunca embutem texto.

## Arquitetura

```
src/
  locales/
    pt-BR/           JSONs por namespace: a11y, child, common, errors,
                     home, notifications, parents
    index.ts         barrel público que monta o mapa de mensagens
  index.ts           translate(), createTranslator(), t, tipos
  index.test.ts
```

### Modelo

- **`messages`**: mapa `{ 'pt-BR': { a11y, child, common, errors, home, notifications, parents } }` — novo idioma = nova entrada + JSONs.
- **`MessageKey`**: tipo gerado das chaves aninhadas (`'home.welcome'`, `'errors.INTERNAL_ERROR'`) — chave inexistente vira erro de compilação.
- **`translate(key, params?, locale?)`**: resolve a chave, interpola `{{name}}` e devolve a própria chave quando não existe (diagnóstico em vez de crash).
- **`createTranslator(locale)`**: fixa o locale e devolve `t`; `export const t` é o tradutor pt-BR padrão.
- Erros de domínio/API usam `DomainErrorCode` como chave em `errors.json` — o código nunca carrega mensagem pronta.

## Uso

```ts
import { t, createTranslator } from '@app/i18n';

t('home.welcome', { name: 'Lia' }); // 'Olá, Lia!'
t('errors.OCCURRENCE_ALREADY_APPROVED');
```

## Testes

```sh
pnpm --filter @app/i18n test
```
