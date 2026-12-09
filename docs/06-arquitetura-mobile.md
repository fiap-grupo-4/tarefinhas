# 06 – Arquitetura do aplicativo mobile

Decisões de base: [ADR 0001](./adr/0001-react-native-expo-no-mobile.md) (React Native + Expo), [ADR 0003](./adr/0003-design-system-e-compartilhamento.md) (design system), [ADR 0008](./adr/0008-clean-architecture-e-patterns.md) (Clean Architecture).

## Stack

| Item | Escolha |
|---|---|
| Framework | React Native com Expo, TypeScript estrito |
| Navegação | Expo Router (rotas por arquivo, espelhando a web) |
| UI | `packages/ui-native` |
| Dados do servidor | TanStack Query com cache persistido |
| Armazenamento | Armazenamento seguro para sessão; armazenamento local chave-valor para cache e fila offline |
| Notificações | Notificações do Expo (push e locais) |
| Outros módulos | Câmera/seletor de imagem (evidência), háptica, áudio, manter tela ativa, fontes |
| Testes | Jest + React Native Testing Library; Maestro para ponta a ponta |
| Build | EAS Build com development builds |

## Camadas

As camadas são as mesmas da web. O que muda é a apresentação e alguns adaptadores.

```mermaid
flowchart TB
  subgraph RN["apps/mobile"]
    App["app/: rotas Expo Router"]
    Mod["modules/: telas e view models"]
    Comp["composition/: composition root"]
    Plat["platform/: adaptadores nativos"]
  end
  UIN["packages/ui-native"]
  Appl["packages/application"]
  Dom["packages/domain"]
  Infra["packages/infrastructure"]

  App --> Mod
  Mod --> UIN
  Mod --> Appl
  Appl --> Dom
  Comp --> Infra
  Comp --> Plat
  Infra -.-> Appl
  Plat -.-> Appl
```

Adaptadores específicos do mobile (`platform/`), todos implementando portas de `application`:

| Porta | Adaptador mobile | Adaptador web equivalente |
|---|---|---|
| `SessionStorage` | Armazenamento seguro | Cookie |
| `NotificationPort` | Notificações do Expo | Alertas em tempo real no app |
| `EvidenceCapture` | Câmera | Upload de arquivo |
| `FeedbackPort` | Háptica + áudio | Áudio |
| `OfflineQueue` | Fila persistida | Não se aplica |
| `SystemPreferences` | Escala de fonte, movimento reduzido e esquema de cores do sistema | Media queries |

## Estrutura de pastas

```
apps/mobile/
  app/
    _layout.tsx                 provedores, fontes, tema
    index.tsx                   redireciona conforme sessão
    (publico)/  entrar, cadastro, convite, parear
    (pais)/
      _layout.tsx               abas: Painel, Confirmações, Tarefas, Mais
      painel/  confirmacoes/  tarefas/  recompensas/
      criancas/  agenda/  familia/  configuracoes/
    (crianca)/
      _layout.tsx               abas: Meu dia, Progresso, Loja
      meu-dia/  progresso/  loja/
      tarefa/[ocorrenciaId].tsx apresentada em tela cheia (Modo foco)
      escolher/[grupoId].tsx
  src/
    modules/                    mesma lista de módulos da web
    composition/
    platform/
```

Os nomes de rotas, módulos e telas são os mesmos da web. Isso sustenta a coerência cognitiva: o que se chama "Fila de confirmação" em um lugar tem o mesmo nome, ícone e ordem no outro.

## Navegação

```mermaid
flowchart TB
  Inicio["Abertura"] --> Sessao{"Há sessão?"}
  Sessao -->|"não"| Publico["Entrar / Cadastro / Parear dispositivo"]
  Sessao -->|"responsável"| Seletor["Quem está usando?"]
  Sessao -->|"dispositivo pareado"| Crianca
  Seletor -->|"perfil de criança"| Crianca["Área da criança<br/>Meu dia, Progresso, Loja"]
  Seletor -->|"responsável"| Pais["Área dos pais<br/>Painel, Confirmações, Tarefas, Mais"]
  Crianca -->|"PIN do responsável"| Pais
  Crianca --> Tarefa["Tarefa guiada em Modo foco"]
  Tarefa --> Crianca
```

No modo simples, as abas da área da criança são substituídas por uma única tela ("Meu dia") com botões grandes para Progresso e Loja.

## Modo foco

- Tela apresentada sem abas, cabeçalho ou gestos de navegação lateral.
- Notificações do próprio app são silenciadas enquanto a sessão de foco está ativa (o manipulador de notificações em primeiro plano as suprime; lembretes locais são adiados).
- A tela permanece ligada durante a atividade.
- Relógio visual (disco que se esvazia) em vez de contagem numérica agressiva; no modo baixo estímulo, o disco muda em passos, sem animação contínua.
- Sair exige um toque em "Pausar"; o progresso das etapas é mantido (RN-21).

Limite conhecido: o app não controla notificações de outros aplicativos. O que se pode oferecer é uma orientação opcional ao responsável para ativar o modo de concentração do sistema.

## Offline

Escopo: "Meu dia" e a execução de tarefas (RNF-29). A área dos pais exige conexão para aprovar.

```mermaid
sequenceDiagram
  participant T as Tela
  participant UC as Caso de uso
  participant R as Repositório com fila
  participant L as Armazenamento local
  participant API as API Node.js

  T->>UC: concluirEtapa / enviarTarefa
  UC->>R: salvar
  R->>L: grava estado otimista + ação na fila com chave de idempotência
  R-->>UC: sucesso local
  UC-->>T: feedback imediato
  Note over R,API: ao reconectar
  R->>API: reenvia ações em ordem
  API-->>R: estado final
  R->>L: substitui o estado otimista
```

- O dia corrente e o seguinte são baixados e mantidos em cache.
- Em caso de conflito, o servidor decide. A criança vê o estado final sem mensagem de erro técnica.
- Fotos de evidência aguardam conexão para envio; a tarefa fica como "enviando".

## Notificações

| Tipo | Destino | Origem |
|---|---|---|
| Pedido de ajuda | Responsáveis | Push pela API, imediato |
| Resumo diário | Responsáveis | Push pela API, no horário escolhido |
| Tarefa aprovada ou devolvida | Criança | Push pela API; suprimido no modo foco |
| Lembrete da próxima atividade | Criança | Notificação local agendada no aparelho, se ativada pela família |

No modo baixo estímulo as notificações da criança são silenciosas (RN-51).

## Preferências e tema

- O provedor de tema combina preferências salvas com as do sistema (esquema de cores, movimento reduzido, escala de fonte).
- O nível de fonte do app multiplica a escala do sistema; os componentes de texto não desativam o ajuste de fonte do sistema.
- As fontes (padrão, leitura facilitada, dislexia) são carregadas na abertura.

Detalhes em [09 – Acessibilidade](./09-acessibilidade.md).

## Testes

| Nível | Ferramenta | Alvo |
|---|---|---|
| Unitário | Jest | View models, fila offline, adaptadores de plataforma |
| Componente | React Native Testing Library | Telas críticas; consultas por papel e rótulo de acessibilidade |
| Ponta a ponta | Maestro | Parear dispositivo, tarefa guiada, pedir ajuda, aprovar |
| Manual | VoiceOver e TalkBack | Roteiro em [09 – Acessibilidade](./09-acessibilidade.md) |
