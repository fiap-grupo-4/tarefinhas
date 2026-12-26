# @app/icons

Registro único de ícones do Tarefinhas, sobre Lucide (`lucide-react` na web, `lucide-react-native` no mobile). Garante que web e native usem exatamente o mesmo conjunto de nomes de ícone.

## Arquitetura

```
src/
  names.ts      iconNames — lista fechada dos nomes disponíveis e o tipo IconName
  types.ts      IconProps (size, color, strokeWidth, a11y)
  web.tsx       componente <Icon> que resolve IconName → componente lucide-react
  native.tsx    componente <Icon> que resolve IconName → componente lucide-react-native
  illustrations.ts  dados de forma das ilustrações (mascote Tico, emblemas de nível)
  names.test.ts garante que cada nome existe nas duas bibliotecas
  index.ts
```

### Modelo

- Os consumidores nunca importam Lucide diretamente — usam `IconName` e o componente `Icon` da plataforma. Assim o catálogo de ícones fica restrito ao que o design system aprovou.
- `names.test.ts` valida que todo `IconName` resolve em ambas as implementações, evitando ícone quebrado em uma plataforma.

## Uso

Web:

```tsx
import { Icon } from '@app/icons/web';

<Icon name="check" size={20} />;
```

Native:

```tsx
import { Icon } from '@app/icons/native';
```

## Testes

```sh
pnpm --filter @app/icons test
```
