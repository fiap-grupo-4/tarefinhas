# ADR 0005 – Não criar BFFs dedicados

- **Status**: aceito
- **Relacionados**: [ADR 0002](./0002-nextjs-vs-reactjs-na-web.md), [ADR 0004](./0004-backend-unico-baas-node.md)

## Contexto

Com um backend único para web e mobile, é preciso avaliar se cada cliente precisa de um Backend for Frontend (BFF): uma camada de servidor exclusiva de um cliente, que agrega e molda dados para ele.

BFFs costumam se justificar quando:

1. Os clientes têm necessidades de dados muito diferentes (telas e payloads distintos).
2. Há muitos serviços por trás e o cliente precisaria orquestrar várias chamadas.
3. Times separados cuidam de cada cliente e precisam evoluir contratos de forma independente.
4. Um cliente precisa esconder segredos ou tokens que o outro trata de outro modo.

## Análise para este projeto

| Condição | Situação aqui |
|---|---|
| Necessidades de dados diferentes | Não. Web e mobile têm as mesmas telas e os mesmos casos de uso; a coerência entre eles é requisito. |
| Muitos serviços a orquestrar | Não. Há um banco e uma API. |
| Times separados | Não. Um time de 3 a 4 pessoas. |
| Tratamento diferente de sessão | Parcial. A web guarda a sessão em cookie `HttpOnly`; o mobile, em armazenamento seguro. |

Apenas o quarto ponto se aplica, e ele é resolvido pelo próprio Next.js: o middleware e a biblioteca de sessão do Supabase para servidor renovam e leem o cookie. Isso é infraestrutura de sessão, não um BFF com regras ou agregações.

## Decisão

**Não criar BFFs.** Web e mobile consomem o mesmo contrato: Supabase (com RLS) e a API Node.js.

No Next.js, o lado servidor fica restrito a:

- gerenciar o cookie de sessão;
- proteger rotas por área;
- ler preferências de acessibilidade para o primeiro HTML.

Route Handlers e Server Actions não devem conter regra de negócio nem agregar dados para as telas.

## Consequências

- Uma camada a menos para implantar, testar e manter.
- Os adaptadores de dados (`packages/infrastructure`) são os mesmos nas duas plataformas, mudando apenas o armazenamento da sessão.
- Consultas agregadas que seriam papel de um BFF (ex.: painel da semana) são resolvidas com views ou funções no Postgres, disponíveis igualmente para os dois clientes.

## Critérios de revisão

Criar um BFF passa a fazer sentido se surgir um terceiro cliente com necessidades distintas (ex.: painel para a escola), se a API for dividida em vários serviços ou se web e mobile passarem a ter telas e times diferentes.
