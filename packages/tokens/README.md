# @app/tokens

Tokens de design do Tarefinhas: primitivas, tokens semânticos e a resolução de tema que aplica as preferências de acessibilidade (modo, contraste, fonte, densidade, movimento). É a base visual de `ui-web`, `ui-native`, `apps/web` e `apps/mobile`.

## Arquitetura

```
src/
  primitives.ts      escala crua: cores, espaçamentos, tipografia, raios
  semantic.ts        tokens semânticos (surface, onSurface, accent, tones) por tema
  themes.ts          definições dos temas disponíveis
  contrast.ts        contrastRatio, relativeLuminance, assertContrast (WCAG)
  resolve-theme.ts   resolveTheme(preferences, system) → ResolvedTheme
  index.ts
scripts/build.ts     gera dist/tokens.css e dist/tokens.json
```

### Modelo

- **Primitivas** nunca são usadas diretamente pelos componentes — toda cor/espaçamento consumido vem de um **token semântico**, o que garante consistência e troca de tema.
- **`resolveTheme`** combina as `ThemePreferences` do perfil (salvas em `preferences`) com as `SystemPreferences` do dispositivo (modo escuro do SO, `prefers-reduced-motion`) e devolve um `ResolvedTheme` completo: cores, tipografia (incluindo OpenDyslexic), densidade, durações de animação e a flag `sounds`.
- **`assertContrast`** é usado em testes para garantir os pares texto/fundo dentro de WCAG.

### Build

Diferente dos demais pacotes, `@app/tokens` gera artefatos: `pnpm --filter @app/tokens build` produz `dist/tokens.css` (variáveis CSS consumidas pela web) e `dist/tokens.json` (fonte serializada). Consumidores rodam esse build antes (`predev`/`prebuild` em ui-web e web). Fontes licenciadas ficam em `assets/fonts` (OpenDyslexic sob SIL OFL 1.1).

## Uso

```ts
import { resolveTheme, themes } from '@app/tokens';

const theme = resolveTheme(profile.preferences, systemPreferences);
// theme.colors, theme.typography, theme.spacing, theme.motion, ...
```

## Testes

```sh
pnpm --filter @app/tokens test   # resolveTheme + contraste + build
```
