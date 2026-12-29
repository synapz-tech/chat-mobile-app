# Backoffice no app — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Fila de retenção, Qualidade (CSAT, Avaliações, Métricas) e Tracker Ads dentro do app, para a equipe trabalhar.

**Architecture:** Uma base em `backoffice/shared` (cliente, lista paginada, consulta simples, formatação, peças de tela). Cada
módulo tem `data/` (tipos, cliente e regras puras, com testes) e uma tela que só compõe as peças da base.

**Tech Stack:** Expo 57, React Native 0.86, TypeScript, twrnc (`useTailwind`), FlashList, true-sheet, Jest.

**Spec:** `docs/superpowers/specs/2026-12-29-backoffice-telas-mobile-design.md`

**Execução:** nativa, na mesma sessão; o responsável aprovou seguir até o fim das três entregas. Commit só com o ok dele.

## Global Constraints

- Nenhuma dependência nova, nenhum módulo nativo novo, nenhuma mudança em API ou workflow.
- `POST ${EXPO_PUBLIC_N8N_BASE_URL || 'https://services.synapz.tech/webhook'}/<rota>`, cabeçalho `api_access_token`, 30 s, sem nova tentativa automática.
- Nada roda com a tela fechada. Execuções por abertura: Retenção 1, CSAT 2, Avaliações 2, Métricas 2, Tracker 1 a 3.
- `null` vindo da API aparece como "—", nunca como zero. Comentário: até 2.000 caracteres.
- Estilo do app: `useTailwind`, página `bg-gray-50`, cartão `bg-white rounded-[13px]`, margem lateral 16, título de seção
  `text-sm font-inter-medium-24 text-gray-700`, botão `Button`, folha `Sheet` + `BottomSheetHeader`. Alvo de toque mínimo 44.
- Cor nunca é o único sinal: todo selo tem texto. Claro e escuro.
- Textos em `pt_BR`, `pt`, `en` e `es`, com os termos do Backoffice web.

## Review Focus

1. Item tratado sai do filtro e a próxima página não pula ninguém (lista por posição).
2. Resposta atrasada de um filtro ou conta anterior não aparece na tela atual.
3. Falha ao salvar: o valor antigo fica, o texto digitado não se perde.
4. Campos ausentes (cliente sem nome, sem plano, sem `contact_id`, nota nula) não quebram nem viram zero.
5. `403 module_disabled` e sessão expirada têm mensagem própria.

## Task 1: Base comum (`src/screens/settings/backoffice/shared/`)

**Produces:**
- `data/client.ts`: `class BackofficeError extends Error { status: number; code: string }`;
  `postWebhook<T>(route: string, token: string, body: Record<string, unknown>): Promise<T>`.
- `data/freeText.ts`: `cleanComment(input: string): string`; `COMMENT_MAX = 2000`.
- `data/format.ts`: `formatBRL`, `formatNumber`, `formatDateTime`, `formatDay`, `isoDay(daysAgo)`, `DASH`.
- `data/period.ts`: `Period { from; to }`, `presetPeriod(days)`, `matchPreset(period)`, `clampPeriod(period, maxDays)`.
- `data/pagedList.ts`: `pagedReducer`, `nextPage(count, pageSize, floor)`, `mergeByKey`.
- `usePagedList<T, M>({ queryKey, enabled, pageSize, keyOf, fetchPage })`, `useRemote<T>({ queryKey, enabled, load })`.
- `useBackofficeSession(): { token, accountId, isAdmin, ready }`, `useOpenConversation()`.
- `ui/`: `BackofficeScreenFrame`, `Card`, `Badge`, `StatGrid`, `Chips`, `Segmented`, `PeriodField`, `FilterSheet`,
  `CommentSheet`, `StateView`, `SectionTitle`, `DayBars`.

- [ ] Testes: corpo sem chaves `undefined`; cabeçalho; `403 {error:"module_disabled"}` → `code`; corpo que não é JSON; tempo esgotado → `code: 'timeout'`.
- [ ] Testes: `nextPage(20,20,0)=2`, `nextPage(17,20,0)=1`, `mergeByKey` descarta repetidos; resposta de outra consulta é ignorada; página sem novidade avança.
- [ ] Testes: `cleanComment` tira caractere invisível e comentário HTML, reduz repetição, corta em 2.000.
- [ ] Implementar; `npx jest src/screens/settings/backoffice/shared` passa.

## Task 2: Retenção (`retention/`) e menu

**Consumes:** Task 1. **Produces:** rota `RetentionScreen`; `menu.ts`: `backofficeSections(isAdmin): MenuSection[]`.

- [ ] Testes: `queue` com filtros; `update_status` sem `comentario` quando vazio; `isTreatmentDirty`, `isCommentCleared`,
  `lastTreatment`, `rankFactors`; `matchesFilter(item, status, nivel)`; menu esconde Avaliações e Métricas de quem não é administrador.
- [ ] Tela: abre em Aberto; número principal `total_filtrado`; folha única com status, comentário e os sinais; conversa por `contact_id`.
- [ ] Teste de tela: salvar com erro mantém o texto e o cartão.

## Task 3: CSAT (`csat/`)

- [ ] Testes: `list` e `stats` sempre com `from`/`to`; `stats` sem `status`; comentário vazio é enviado (apaga); `matchesFilter`.
- [ ] Tela: abre em Pendentes; Resolver/Reabrir e Anotar.

## Task 4: Avaliações (`qa/`), administrador

- [ ] Testes: `setor` sempre enviado; `stats` sem `review_status`; veredito e nota ausentes; chave por `conversation_id`.
- [ ] Tela: Suporte | Comercial, nota contra a meta, detalhe, Marcar revisada, Comentar, Abrir conversa.

## Task 5: Métricas (`metrics/`), administrador, só leitura

- [ ] Testes: duração (`45 s`, `12 min`, `2 h 05`), `null` → "—", ordem dos atendentes.
- [ ] Tela: medianas, contadores e atendentes.

## Task 6: Tracker Ads (`tracker/`)

**Produces:** `trackerMode(accountId, isAdmin): 'funnel' | 'reserve'`; `modeAfterError(error): 'reserve' | null`.

- [ ] Testes: conta 41 → funil para todos; conta 4 → funil só para administrador; outras → reserva; só `funnel_not_enabled`
  e `money_forbidden` levam à reserva; dinheiro nunca aparece na reserva; `null` → "—".
- [ ] Telas: Leads (atalhos, filtros, linha do tempo, conversa) e Números. Período até 180 dias, só pelo calendário.

## Task 7: Verificação

- [ ] `npx jest`, `npx tsc --noEmit`, `npx eslint` nos arquivos tocados.
- [ ] Simulador: cada tela no claro e no escuro, texto longo, lista vazia, erro.
- [ ] Revisão independente da branch e correção do que ela achar.
