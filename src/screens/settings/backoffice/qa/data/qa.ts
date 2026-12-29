import i18n from '@/i18n';

import { postWebhook } from '../../shared/data/client';
import { cleanComment } from '../../shared/data/free-text';
import { sentenceCase } from '../../shared/data/format';
import { presetPeriod, type Period } from '../../shared/data/period';
import type { Tone } from '../../shared/ui/data-display';

export type QaSector = 'suporte' | 'comercial';
export type QaVerdict = 'correto' | 'parcial' | 'incorreto';
export type QaReviewStatus = 'pendente' | 'revisada';
export type QaStepStatus = 'feito' | 'nao_feito' | 'nao_aplicavel' | 'nao_verificavel';

export const SECTORS: QaSector[] = ['suporte', 'comercial'];
export const VERDICTS: QaVerdict[] = ['correto', 'parcial', 'incorreto'];
export const CRITERIA = {
  suporte: ['resolucao', 'correcao_tecnica', 'acompanhamento', 'respeito'],
  comercial: ['resolucao', 'qualificacao_comercial', 'acompanhamento', 'respeito'],
} as const;
export const TAGS: readonly string[] = [
  'nao_resolvido',
  'info_incorreta',
  'falta_acompanhamento',
  'demora_atendimento',
  'comunicacao_confusa',
  'desrespeito',
  'abandono',
  'processo_incorreto',
  // Sales only
  'oferta_incorreta',
  'sem_tentativa_fechamento',
  'expectativa_irreal',
  'follow_up_ausente',
];

/** A topic this version does not know still shows up, with the API's own word. */
export const tagLabel = (tag: string) =>
  TAGS.includes(tag) ? i18n.t(`QA.TAG.${tag}`) : sentenceCase(tag.replace(/_/g, ' '));

export const MAX_SCORE = 10;
const DEFAULT_TARGET = 8.5;
const NEAR_TARGET = 1.5;

export interface QaStep {
  id: string;
  texto: string;
  status: string;
}

export interface QaReview {
  conversation_id: number;
  resolved_at?: string;
  evaluated_at?: string;
  agente_nome?: string | null;
  veredito?: string;
  nota?: number;
  subnota_resolucao?: number;
  subnota_correcao_tecnica?: number;
  subnota_qualificacao_comercial?: number;
  subnota_acompanhamento?: number;
  subnota_respeito?: number;
  tags?: string[];
  pontos_positivos?: string[];
  pontos_negativos?: string[];
  violacoes?: string[];
  resumo?: string;
  review_status?: string;
  review_comment?: string;
  diretriz_titulo?: string;
  checklist?: QaStep[];
  aderencia_pct?: number;
  resumo_processo?: string;
}

export interface QaStats {
  total: number;
  nota_media: number;
  meta_nota?: number;
  com_violacoes: number;
  by_veredito: Partial<Record<QaVerdict, number>>;
  by_agente: { agente_id: number | null; agente_nome: string | null }[];
  pendentes: number;
}

export interface QaFilters {
  verdict: QaVerdict | '';
  agentId: string;
  period: Period;
}

export type QaView = QaReviewStatus | '';

const DEFAULT_DAYS = 30;
export const defaultFilters = (): QaFilters => ({
  verdict: '',
  agentId: '',
  period: presetPeriod(DEFAULT_DAYS),
});

export function countFilters({ verdict, agentId, period }: QaFilters): number {
  const initial = defaultFilters().period;
  const isOtherPeriod = period.from !== initial.from || period.to !== initial.to;
  return (verdict ? 1 : 0) + (agentId ? 1 : 0) + (isOtherPeriod ? 1 : 0);
}

export const isReviewed = (review: QaReview) => review.review_status === 'revisada';

export function belongsTo(review: QaReview, view: QaView): boolean {
  return !view || isReviewed(review) === (view === 'revisada');
}

/** The API may send a verdict this version does not know. */
export const knownVerdict = (value: string | undefined) =>
  VERDICTS.find(verdict => verdict === value) ?? null;

export const VERDICT_TONE: Record<QaVerdict, Exclude<Tone, 'info' | 'neutral'>> = {
  correto: 'success',
  parcial: 'warning',
  incorreto: 'danger',
};

export const targetOf = (stats: QaStats | null) => stats?.meta_nota ?? DEFAULT_TARGET;

export function scoreTone(score: number | undefined, target: number): Tone {
  if (score === undefined || !Number.isFinite(score)) return 'neutral';
  if (score >= target) return 'success';
  return score >= target - NEAR_TARGET ? 'warning' : 'danger';
}

export interface AgentOption {
  value: string;
  label: string;
}

/** Filtered numbers only carry the filtered agent, so the known ones are kept. */
export function mergeAgents(known: AgentOption[], stats: QaStats | null): AgentOption[] {
  const byId = new Map(known.map(agent => [agent.value, agent]));
  for (const { agente_id, agente_nome } of stats?.by_agente ?? []) {
    if (agente_id !== null && agente_nome) {
      byId.set(String(agente_id), { value: String(agente_id), label: agente_nome });
    }
  }
  return [...byId.values()].sort((a, b) => a.label.localeCompare(b.label, 'pt-BR'));
}

const ROUTE = 'qa-atendimento';
export const PAGE_SIZE = 25;

const scope = (accountId: number, sector: QaSector, filters: QaFilters) => ({
  account_id: accountId,
  setor: sector,
  from: filters.period.from,
  to: filters.period.to,
  veredito: filters.verdict || undefined,
  agente_id: filters.agentId ? Number(filters.agentId) : undefined,
});

export function fetchReviews(
  token: string,
  accountId: number,
  sector: QaSector,
  filters: QaFilters,
  view: QaView,
  page: number,
): Promise<{ items: QaReview[]; total: number }> {
  return postWebhook(ROUTE, token, {
    action: 'list',
    ...scope(accountId, sector, filters),
    review_status: view || undefined,
    page,
    page_size: PAGE_SIZE,
  });
}

/** Without the review status: the pending count must not depend on the tab. */
export async function fetchStats(
  token: string,
  accountId: number,
  sector: QaSector,
  filters: QaFilters,
): Promise<QaStats> {
  const { stats } = await postWebhook<{ stats: QaStats }>(ROUTE, token, {
    action: 'stats',
    ...scope(accountId, sector, filters),
  });
  return stats;
}

export async function saveStatus(
  token: string,
  accountId: number,
  conversationId: number,
  status: QaReviewStatus,
): Promise<QaReview> {
  const { item } = await postWebhook<{ item: QaReview }>(ROUTE, token, {
    action: 'update_status',
    account_id: accountId,
    conversation_id: conversationId,
    status,
  });
  return item;
}

export async function saveComment(
  token: string,
  accountId: number,
  conversationId: number,
  comment: string,
): Promise<QaReview> {
  const { item } = await postWebhook<{ item: QaReview }>(ROUTE, token, {
    action: 'update_comment',
    account_id: accountId,
    conversation_id: conversationId,
    comentario: cleanComment(comment),
  });
  return item;
}
