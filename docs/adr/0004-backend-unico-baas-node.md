# ADR 0004 – Backend único: BaaS + API Node.js fina

- **Status**: aceito
- **Relacionados**: [ADR 0005](./0005-sem-bff-dedicado.md), [07 – Arquitetura backend](../07-arquitetura-backend.md), [04 – System design](../04-system-design.md)

## Contexto

Web e mobile oferecem as mesmas funcionalidades para os mesmos usuários. O time quer avaliar um backend único em Node.js e definiu a preferência por um BaaS (Firebase ou Supabase) para autenticação, banco e tempo real, deixando o Node.js como camada fina.

Necessidades do backend:

- Autenticação por e-mail e senha, convites e sessão restrita para a criança.
- Dados relacionais: família, responsáveis, crianças, tarefas, ocorrências, extrato de pontos, trocas, eventos escolares.
- Consultas agregadas (painel da semana por filho).
- Tempo real para fila de confirmação e pedidos de ajuda.
- Armazenamento privado de fotos de evidência.
- Regras que não podem ficar no cliente: crédito e débito de pontos, aprovação, convites, envio de notificações, geração de ocorrências recorrentes.

## Backend único x um backend por cliente

Um backend por cliente duplicaria regras de negócio e abriria espaço para divergência entre web e mobile, sem nenhum ganho: os dois clientes têm os mesmos casos de uso. **Backend único.**

## Supabase x Firebase

| Critério | Supabase | Firebase |
|---|---|---|
| Modelo de dados | PostgreSQL relacional; joins, agregações e transações | Firestore, orientado a documentos; agregações e relações exigem desnormalização |
| Aderência ao domínio | Alta: extrato de pontos, histórico de aprovação e painel semanal são naturalmente relacionais | Média: saldos e painéis precisariam de documentos derivados mantidos por funções |
| Autorização | Row Level Security em SQL, testável | Security Rules em linguagem própria |
| Tempo real | Mudanças do Postgres por canal | Listeners do Firestore, muito maduros |
| Offline no mobile | Não é nativo; precisa de fila local | Persistência offline nativa no SDK |
| Push | Não oferece; usar serviço de push do Expo | Firebase Cloud Messaging |
| Portabilidade | Postgres padrão, código aberto | Formato proprietário |
| Tipos para TypeScript | Geração de tipos a partir do schema | Manual |

## Decisão

1. **Backend único** para web e mobile.
2. **Supabase** como BaaS: Auth, PostgreSQL com Row Level Security, Realtime e Storage.
3. **API Node.js fina** (Fastify + TypeScript) para tudo que exige confiança do servidor.

O ponto fraco do Supabase (offline) é tratado no cliente mobile com cache e fila de ações (ver [06 – Arquitetura mobile](../06-arquitetura-mobile.md)). Push é resolvido pelo serviço de notificações do Expo, chamado pela API.

## Divisão de responsabilidades

| Operação | Caminho | Motivo |
|---|---|---|
| Login, cadastro, recuperação de senha | Cliente → Supabase Auth | Funcionalidade pronta e segura |
| Leituras (meu dia, painel, loja, agenda) | Cliente → Supabase, protegido por RLS | Sem lógica; RLS garante o isolamento por família |
| CRUD simples (tarefas, experiências, crianças, eventos escolares, preferências) | Cliente → Supabase, protegido por RLS | Validação compartilhada no pacote `domain`; restrições no banco |
| Tempo real | Cliente ← Supabase Realtime | Nativo |
| Enviar tarefa, aprovar, devolver, aprovar em lote | Cliente → API Node | Altera pontos, habilidades e histórico em transação |
| Solicitar, entregar e cancelar troca | Cliente → API Node | Débito e estorno de pontos |
| Convites e pareamento de dispositivo da criança | Cliente → API Node | Emissão e validação de códigos |
| Pedido de ajuda | Cliente → API Node | Dispara notificação imediata |
| Geração de ocorrências, fechamento do dia, resumo diário | Tarefas agendadas na API Node | Não dependem de cliente aberto |

Regra simples para o time: **se a operação mexe em pontos, em estado de confirmação ou envia notificação, passa pela API. O resto vai direto ao Supabase com RLS.**

Os clientes não conhecem essa divisão: eles chamam casos de uso, que dependem de portas; os adaptadores decidem o caminho (ver [ADR 0008](./0008-clean-architecture-e-patterns.md)).

## Consequências

- As tabelas sensíveis (extrato de pontos, histórico de aprovação, trocas) não têm política de escrita para clientes; só a API, com chave de serviço, escreve nelas.
- Há dois lugares com regras de acesso (RLS e API). As políticas de RLS precisam de testes automatizados.
- A API é pequena e sem estado, adequada a hospedagem gratuita. Tarefas agendadas precisam de um agendador externo ou do agendador do próprio Postgres, pois instâncias gratuitas podem hibernar.

## Critérios de revisão

- Se a quantidade de operações na API crescer a ponto de quase nada ir direto ao Supabase, simplificar: tudo pela API.
- Se o offline se tornar requisito forte também na web, reavaliar Firebase ou uma solução de sincronização local.
