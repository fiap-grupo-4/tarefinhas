# ADR 0007 – Web: monólito modular x microsserviços e microfrontends

- **Status**: aceito
- **Relacionados**: [ADR 0002](./0002-nextjs-vs-reactjs-na-web.md), [05 – Arquitetura web](../05-arquitetura-web.md), [07 – Arquitetura backend](../07-arquitetura-backend.md)

## Contexto

O briefing pede "separação clara entre módulos (painel, tarefas, perfil, configurações)" e cita "comunicação entre microapps, **caso utilize**". Ou seja: modularidade é obrigatória; microapps são opcionais.

A pergunta se aplica a dois níveis:

- **Frontend web**: microfrontends (aplicações independentes compostas em tempo de execução) ou uma aplicação dividida em módulos.
- **Backend**: microsserviços ou uma API única dividida em módulos.

## Quando a separação física se justifica

| Motivo comum | Situação aqui |
|---|---|
| Vários times precisando implantar de forma independente | Um time de 3 a 4 pessoas |
| Partes com necessidades de escala muito diferentes | Carga pequena e uniforme |
| Tecnologias diferentes por parte | Tudo em TypeScript e React |
| Isolamento de falhas entre domínios críticos | Não há domínio que precise sobreviver sozinho |
| Base de código grande demais para um build | Não é o caso |

Nenhum dos motivos se aplica.

## Custos da separação física

- **Microfrontends**: configuração de Module Federation ou similar com Next.js, versão compartilhada de React e do design system, comunicação entre apps por eventos, sessão compartilhada, carregamento mais lento e testes ponta a ponta mais difíceis. Além disso, temas e preferências de acessibilidade precisariam ser propagados a cada microapp, com risco de inconsistência, justamente no ponto mais avaliado.
- **Microsserviços**: várias implantações, comunicação em rede entre serviços, transações distribuídas (aprovar uma tarefa mexe em ocorrência, pontos, habilidade e histórico ao mesmo tempo) e observabilidade mais complexa.

## Decisão

- **Web**: uma aplicação Next.js organizada como **monólito modular**.
- **API**: uma aplicação Node.js organizada em **módulos**, com um único banco.

## Como a modularidade é garantida

Módulos (os mesmos nomes em web, mobile e API):

| Módulo | Conteúdo |
|---|---|
| `conta` | Cadastro, login, família, convites, pareamento |
| `criancas` | Gestão de perfis de crianças |
| `tarefas` | CRUD de tarefas, ocorrências, tarefa guiada, modo foco, Eu escolho |
| `confirmacao` | Fila de confirmação, aprovação, devolução, histórico |
| `painel` | Painel da semana, Meu dia |
| `gamificacao` | Pontos, habilidades, conquistas, Meu progresso |
| `loja` | Experiências e trocas |
| `agenda-escolar` | Eventos escolares |
| `ajuda` | Pedidos de ajuda |
| `alertas` | Notificações e resumo |
| `configuracoes` | Preferências de acessibilidade e perfil |

Regras:

1. Cada módulo expõe uma API pública por um arquivo `index.ts`. Outros módulos só importam desse arquivo.
2. Importações entre módulos fora da API pública são bloqueadas por lint.
3. Módulos não compartilham estado global; comunicam-se por casos de uso ou por eventos de domínio.
4. Cada módulo tem suas próprias telas, casos de uso, portas e testes.
5. No Next.js, cada módulo é carregado sob demanda pela divisão de código por rota.

Com essas regras, extrair um módulo para um microapp ou serviço no futuro é uma mudança de empacotamento, não de reescrita.

## Consequências

- Uma implantação para a web e uma para a API.
- A exigência do briefing de separação clara entre módulos é atendida e pode ser demonstrada pela estrutura de pastas e pelas regras de lint.
- No vídeo, vale explicar que microapps foram avaliados e descartados com justificativa.

## Critérios de revisão

Reavaliar se um novo produto (ex.: portal da escola) precisar reutilizar módulos de forma independente ou se o time crescer e for dividido por domínio.
