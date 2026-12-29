# Backoffice no app: Retenção, Qualidade e Tracker Ads — Design

**Data:** 2026-12-29
**Status:** aprovado pelo responsável em 2026-12-29
**Fonte dos contratos:** repositório `backoffice` (`origin/main`, db1fd6a) e `agent-isp-n1`
(`origin/main:tools/*/README.md`; no funil, `origin/main:tools/ads_funnel_db/CONTRATOS.md`). O `stats` do CSAT em
produção é mais novo que o README: aplica os filtros e devolve `technicians` (conferido em 29/12/2026).

## Para que serve

A equipe trabalha no Backoffice pelo celular: vê o que está pendente, abre a conversa, muda o status e
comenta, sem precisar do computador. Hoje o app só tem o Diagnóstico de rede.

**Pedido pelo responsável:** Tracker Ads, fila de retenção e a parte de qualidade; o foco é a equipe
trabalhando (status, comentários, fila). As demais decisões abaixo são propostas, marcadas com (P).

## Entra e não entra

**Entra**

1. **Retenção**: fila de clientes em risco.
2. **Qualidade**: CSAT, Avaliações (Suporte e Comercial) e Métricas de atendimento.
3. **Tracker Ads**: números, leads e linha do tempo do lead.

**Não entra (P)**

- Diretrizes de qualidade: é edição de texto longo, só de administrador.
- Tracker: aba Campanhas em árvore, Configurar, conexão com a Meta e exportar CSV/PDF.
- Métricas: horário da equipe, pausas, por time, fila por hora e exportar.
- Leads comerciais, Campanhas, Produtos, Ofertas, Gammu, Meta Ads e Root.
- Atualização automática e notificação push dessas telas.
- Mudança em API ou workflow do n8n. Se uma API recusar o login do app, a tela para e o caso volta ao responsável.

**Seria um fracasso se:** a pessoa visse dados de outra conta; um status parecesse salvo sem ter sido;
o app aumentasse a carga do n8n sem ninguém usar a tela.

## Caminhos considerados

| Caminho | A favor | Contra |
|---|---|---|
| **Tela própria por módulo (escolhido)** | Feita para o celular; segue o Diagnóstico de rede; entrega por partes | Mais trabalho por tela |
| Fila única de pendências | Menos toques | Consulta todos os módulos a cada abertura; mistura permissões e assuntos |
| Backoffice web dentro do app | Todas as telas de uma vez | Telas de computador; o web usa um cookie que o app não consegue gerar |

O responsável indicou os módulos depois de ver os três caminhos; a tela por módulo é a leitura que fizemos disso.

## Acesso

| Tela | Quem vê no app (P) |
|---|---|
| Retenção, CSAT, Tracker Ads, Diagnóstico de rede | Qualquer usuário da conta |
| Avaliações e Métricas de atendimento | Só administrador da conta |

- O papel vem de `selectCurrentUserAccount(...).role === 'administrator'`, da conta ativa.
- Motivo: Avaliações e Métricas mostram o desempenho de cada atendente pelo nome. Isso só esconde a
  tela; a API continua respondendo a qualquer usuário da conta.
- `403 module_disabled` mostra "Módulo não ativo nesta conta", com "Verificar de novo". O item continua no menu.
- Trocar de conta no app descarta os dados da conta anterior.

## Base comum (`src/screens/settings/backoffice/shared/`)

- **Cliente HTTP:** um `postAction` igual ao do Diagnóstico de rede: `POST` na base
  `EXPO_PUBLIC_N8N_BASE_URL` (padrão `https://services.synapz.tech/webhook`), cabeçalho
  `api_access_token`, corpo `{ action, account_id, ... }`. Resposta com `success: false` ou não 2xx vira
  erro com `status` e `code`. Limite de 30 s, com `AbortController`.
- **Tentar de novo:** nada automático. A tela mostra o erro e o botão "Tentar de novo".
- **Componentes:** cartão de número, seletor de período, folha de filtros, folha de comentário (até 2.000
  caracteres), selo de status, estados de carregando, vazio e erro.
- **Estado:** hook com reducer por tela, como no Diagnóstico de rede. Sem biblioteca nova. Resposta de um
  filtro antigo nunca substitui a do filtro atual.
- **Gravar:** botão travado enquanto salva; a lista só muda com o item que a API devolve. Se falhar, o valor
  antigo fica e aparece o aviso. O texto do comentário não se perde.
- **Listas:** rolagem infinita e puxar para atualizar.
- **Depois de salvar (P):** a pessoa continua onde estava. O cartão que não cabe mais no filtro sai da lista. As
  APIs paginam por posição, então a próxima página é calculada pelo que restou na tela
  (`piso(itens ÷ tamanho da página) + 1`), e itens repetidos são descartados pela chave. Assim nenhum pendente é pulado.
- **Tema:** claro e escuro, pelo `useTailwind`. O menu do Backoffice passa a respeitar o tema escuro. O
  Diagnóstico de rede continua como está, só claro.
- **Textos:** `pt_BR`, `en` e `es`, com os mesmos termos do Backoffice web (`src/i18n`).
- O Diagnóstico de rede não é reescrito para usar esta base.

### Menu do Backoffice

```
Backoffice
OPERAÇÃO
  Fila de retenção        Clientes com risco de cancelar   ›
  Diagnóstico de rede     Casos de instabilidade e queda   ›
QUALIDADE
  CSAT                    Avaliações dos clientes          ›
  Avaliações  (admin)     Notas dos atendimentos           ›
  Métricas    (admin)     Fila e tempo de resposta         ›
MARKETING
  Tracker Ads             Leads dos anúncios               ›
```

## 1. Fila de retenção

**API:** `churn-retencao`, ações `queue` e `update_status`. 1 execução ao abrir.

```
Fila de retenção                      [filtro]
 28 abertos         R$ 3.190,40/mês em risco
 No período: Alto 12 · Médio 20 · Radar 41
[Aberto] [Em contato] [Tratado] [Ignorado] [Todos]
┌──────────────────────────────────────────┐
│ João da Silva            Alto · 100      │
│ R$ 89,90/mês                             │
│ Alto risco de cancelamento: 3 chamados…  │
│ Aberto             [Conversa] [Tratar]   │
└──────────────────────────────────────────┘
```

- Abre em **Aberto**, na ordem da API (maior risco primeiro), 20 por página. A API, sem `nivel`, devolve
  alto e médio; "Radar" só aparece quando escolhido no filtro.
- Filtros: status, nível e período de entrada na fila (`from`/`to`, vazio por padrão).
- O número principal é `total_filtrado`: acompanha o filtro e diminui quando a equipe trata alguém. A linha
  alto, médio e radar vem de `stats`, conta todos os status e só muda com o período; a receita em risco também
  vem de `stats` e cai quando o cliente é tratado ou ignorado.
- Tocar no cartão abre o detalhe: narrativa, fatores com pontos, último tratamento e comentário.
- **Tratar:** folha com os quatro status e o comentário, já com o texto salvo. A API não apaga comentário:
  esvaziar o campo mostra esse aviso e não conta como mudança.
- **Conversa:** com `contact_id`, busca as conversas do contato (`getContactConversations`) e abre a de
  atividade mais recente. Sem conversa, avisa. Sem `contact_id`, o botão não aparece.
- Depois de salvar, a primeira página é pedida de novo para atualizar os números (1 execução a mais), sem
  mexer na posição da lista.

## 2. Qualidade

### 2a. CSAT

**API:** `csat-atendimento`, ações `list`, `stats`, `update_status`, `update_comment`. 2 execuções ao abrir.

- Período padrão: 30 dias, hoje incluído. Nunca mandar sem `from`/`to`: a API leria o histórico inteiro.
- Topo: média, total, promotores, neutros, detratores e pendentes. O `stats` recebe os mesmos filtros da lista,
  menos o de status: senão, ao abrir em Pendentes, o topo contaria só os pendentes.
- Abre em **Pendentes**. Filtros: status, categoria, técnico (de `stats.technicians`) e período.
- Cartão: nota, cliente, técnico, data, assunto e o comentário do cliente. Ações: Resolver/Reabrir e Anotar
  (vazio apaga a anotação).
- Não há botão de conversa: a API não devolve o número dela. O cartão mostra protocolo e ordem de serviço.

### 2b. Avaliações (administrador)

**API:** `qa-atendimento`, ações `list`, `stats`, `update_status`, `update_comment`. 2 execuções ao abrir.

- Alternador **Suporte | Comercial** no topo, que manda sempre `setor`. Trocar refaz as 2 consultas.
- Período padrão: 30 dias. Topo: nota média contra a meta (`meta_nota`, padrão 8,5), total, com violações e
  pendentes de revisão. O `stats` não recebe o filtro de revisão, pelo mesmo motivo do CSAT.
- Abre em **Pendentes**. Filtros: revisão, veredito, atendente (de `stats.by_agente`) e período.
- Cartão: nota, veredito, atendente, data e resumo. O detalhe traz subnotas, pontos positivos e negativos,
  violações, etiquetas e, quando houver, o checklist do processo.
- Ações: Marcar revisada/Voltar a pendente, Comentar (vazio apaga) e Abrir conversa por `conversation_id`,
  como no Diagnóstico de rede.

### 2c. Métricas de atendimento (administrador, só leitura)

**API:** `atendimento-metricas`, ações `resumo` e `por_atendente`. 2 execuções ao abrir.

- Período padrão: 30 dias, só filtro de período.
- Cartões com a mediana e a quantidade: fila, primeira resposta, resposta e encerramento (este só quando vier).
- Contadores: aguardando agora, em atendimento, sem atendimento, sem resposta e fora do horário.
- Lista por atendente com as mesmas medianas. Tempos em horas de expediente, como no web.
- Aviso quando houver `caixas_sem_horario`.

## 3. Tracker Ads

O web tem dois modos, e o app segue a mesma regra:

- **Funil** (`ads-funnel`): conta 41 (todos) e conta 4 (só administradores).
- **Reserva** (`ads-referral`): as demais contas e os atendentes da conta 4. Também quando o funil responde
  `funnel_not_enabled` ou `money_forbidden`. Outro erro mostra erro, sem trocar de modo.

A lista de contas é uma cópia de `backoffice/src/constants/metaAds.ts`. **Consequência:** abrir o funil para
uma conta nova pede versão nova do app; até lá, ela vê o modo reserva.

**Período padrão:** 30 dias. Limite de 180 dias no app, nos dois modos. O período é escolhido no calendário,
nunca digitado: uma data pela metade abre o período demais.

### Aba Leads (abre nela)

- **Funil:** ação `touches`, 1 execução (`page_size` 25). Atalhos **Sem resposta** e **Sem etapa há 7 dias**, com
  os números de `counts`. Filtros: etapa (`group`) e responsável. Se `chat_fields` vier falso, somem
  "Sem resposta" e responsável; com `chat_limit_hit`, o app pede um período menor.
- Cartão do funil: nome curto ou "Conversa #N", campanha e anúncio, etapa, responsável e "Sem resposta".
- **Reserva:** ação `list`, 1 execução (`page_size` 25). Filtros: com ou sem resposta e situação no funil.
  Cartão: nome, anúncio, primeira mensagem, etapa, responsável e situação da resposta.
- **Abrir conversa:** pelo `conversation_display_id` (funil) ou `conversation_id` (reserva).
- **Linha do tempo** (só no funil): ação `lead`, 1 execução ao abrir o lead.

### Aba Números

- **Funil:** ação `metrics` com `level: "campaign"`, 1 execução. Leads, qualificados, agendados e vendas,
  investimento, custos e retorno quando existirem; funil do período; leads e vendas por dia; lista por
  campanha. `null` aparece como "—", nunca como zero. A clínica lê "Fecharam" no lugar de "Vendas".
- **Reserva:** ação `stats` do `ads-referral`, 1 execução. Total, respondidos, com card, vendidos, perdidos e
  lista por anúncio. Sem investimento, custo, retorno ou valor ganho.

**Ao abrir:** no funil, `metrics` (decide o modo) e `touches`: 2 execuções. No modo reserva, só `list`: 1. Quem
cai na reserva por recusa do funil gasta 1 a mais. A aba Números da reserva pede `stats` ao ser aberta.

O Tracker no app é só de leitura: a etapa do lead muda na conversa e no Kanban, como hoje.

## Carga no n8n

| Tela | Ao abrir | Cada filtro ou página | Cada gravação |
|---|---|---|---|
| Retenção | 1 | 1 | 2 (gravar e reler) |
| CSAT | 2 | status ou página 1, outro filtro 2 | 2 (gravar e reler os números) |
| Avaliações | 2 | revisão ou página 1, outro filtro 2 | 2 (gravar e reler os números) |
| Métricas | 2 | 2 | — |
| Tracker Ads | 1 a 3 | 1 a 2 | — |

Nada roda com a tela fechada. Voltar de uma conversa não consulta de novo.

## Entregas

Uma por vez, cada uma testada no app antes da próxima:

1. Base comum, menu e **Retenção** (a menor; valida a base com gravação de verdade).
2. **Qualidade**: CSAT, Avaliações e Métricas.
3. **Tracker Ads** (a maior).

Cada entrega vira um pull request próprio para a `develop`. Nas lojas, uma versão só com as três, depois da
4.11.7 (P): cada envio passa por revisão. Se uma API travar uma tela, a versão sai com as que estiverem prontas.
Não há módulo nativo novo.

## Como testar

- **Automático:** testes de cliente, reducer, formatação, acesso por papel e escolha do modo do Tracker.
  `tsc`, ESLint e a suíte inteira passando.
- **APIs, antes de cada tela:** uma leitura por API com o login do app, para confirmar que aceita
  `api_access_token`. No código, as seis preveem; em produção, só o Diagnóstico de rede foi visto funcionando.
- **No simulador de iPhone e no emulador Android:** claro e escuro, sem internet, lista vazia, módulo desligado e troca de conta.
- **Gravação:** só em registro que o responsável indicar, na hora do teste. O status volta ao que era, mas na Retenção
  ficam o comentário, quem tratou e o histórico: a API não apaga isso.
- **Papéis:** um login de administrador e um de atendente, feitos pelo responsável no aparelho de teste.

## Fica com quem constrói

Nomes de arquivos e componentes, ícones, espaçamento, textos secundários e desenho dos gráficos, seguindo o
Diagnóstico de rede e o Backoffice web.
