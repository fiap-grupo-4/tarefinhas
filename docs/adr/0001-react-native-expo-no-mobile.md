# ADR 0001 – React Native com Expo no mobile

- **Status**: aceito
- **Relacionados**: [ADR 0003](./0003-design-system-e-compartilhamento.md), [ADR 0006](./0006-monorepo-vs-multirepo.md), [06 – Arquitetura mobile](../06-arquitetura-mobile.md)

## Contexto

O briefing aceita Flutter ou React Native. O time definiu React Native. Resta decidir como iniciar o projeto: Expo ou React Native CLI puro.

Fatores relevantes:

- A web será em React (ver [ADR 0002](./0002-nextjs-vs-reactjs-na-web.md)), então TypeScript, domínio e casos de uso podem ser compartilhados.
- O app precisa de notificações push, câmera (foto de evidência), armazenamento seguro, fontes customizadas, vibração e som.
- Time de 3 a 4 pessoas, sem tempo para manter configuração nativa de iOS e Android.

## Alternativas

| Alternativa | Prós | Contras |
|---|---|---|
| **Expo (com development builds e EAS)** | Módulos prontos para push, câmera, armazenamento seguro, fontes e háptica; build na nuvem sem Mac; roteamento por arquivos com Expo Router, parecido com o Next.js; suporte documentado a monorepo | Dependência do ciclo de SDK do Expo; bibliotecas com código nativo fora do ecossistema exigem development build |
| React Native CLI | Controle total do projeto nativo | Configuração e manutenção de Xcode/Gradle; build de iOS exige Mac; mais tempo gasto fora do produto |
| Flutter | Bom desempenho e UI consistente | Outra linguagem (Dart); nenhum compartilhamento de domínio, casos de uso ou tokens em TypeScript com a web |

## Decisão

Usar **React Native com Expo**, Expo Router para navegação e EAS para builds e distribuição interna.

## Consequências

- Domínio, casos de uso, validações e tokens são os mesmos pacotes TypeScript usados pela web.
- A estrutura de rotas do mobile espelha a da web (grupos `(crianca)` e `(pais)`), o que ajuda na coerência cognitiva exigida pelo briefing.
- O "modo foco" depende do que o sistema operacional permite: o app silencia as próprias notificações e mantém a tela ativa, mas não bloqueia notificações de outros apps. Isso deve ser dito no vídeo de apresentação.
- A configuração do Metro com pnpm em monorepo deve ser validada em um spike logo na fundação (história F-03 do [backlog](../12-backlog.md)).

## Critérios de revisão

Rever se surgir necessidade de módulo nativo sem suporte no Expo ou se o EAS no plano gratuito limitar o ritmo de builds do time.
