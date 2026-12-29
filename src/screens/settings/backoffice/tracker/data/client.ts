import { postWebhook } from '../../shared/data/client';
import { presetPeriod, type Period } from '../../shared/data/period';
import type {
  FunnelLead,
  FunnelLeadsPage,
  FunnelMetrics,
  LeadGroup,
  ReserveLead,
  ReserveStats,
  TimelineEvent,
} from './types';

const FUNNEL = 'ads-funnel';
const RESERVE = 'ads-referral';
export const PAGE_SIZE = 25;
/** The reserve keeps 180 days; both modes stop there. */
export const MAX_DAYS = 180;
export const DEFAULT_DAYS = 30;

export type FunnelView = 'all' | 'no_reply' | 'needs_stage';

export interface FunnelLeadFilters {
  group: LeadGroup | '';
  assigneeId: string;
}

export const NO_FUNNEL_FILTERS: FunnelLeadFilters = { group: '', assigneeId: '' };

export type ReserveView = 'all' | 'sem_resposta' | 'com_resposta';
export type ReserveSituation = '' | 'com_kanban' | 'sem_kanban' | 'open' | 'won' | 'lost';

export const defaultPeriod = () => presetPeriod(DEFAULT_DAYS);

const funnelScope = (accountId: number, { from, to }: Period) => ({
  account_id: accountId,
  since: from,
  until: to,
});

export const fetchMetrics = (
  token: string,
  accountId: number,
  period: Period,
): Promise<FunnelMetrics> =>
  postWebhook(FUNNEL, token, {
    action: 'metrics',
    ...funnelScope(accountId, period),
    level: 'campaign',
  });

export const fetchFunnelLeads = (
  token: string,
  accountId: number,
  period: Period,
  view: FunnelView,
  { group, assigneeId }: FunnelLeadFilters,
  page: number,
): Promise<FunnelLeadsPage> =>
  postWebhook(FUNNEL, token, {
    action: 'touches',
    ...funnelScope(accountId, period),
    no_reply: view === 'no_reply' || undefined,
    needs_stage: view === 'needs_stage' || undefined,
    group: group || undefined,
    assignee_id: assigneeId ? Number(assigneeId) : undefined,
    page,
    page_size: PAGE_SIZE,
  });

export const fetchLead = (
  token: string,
  accountId: number,
  conversationId: number,
): Promise<{ lead: FunnelLead; events: TimelineEvent[] }> =>
  postWebhook(FUNNEL, token, {
    action: 'lead',
    account_id: accountId,
    conversation_display_id: conversationId,
  });

export const fetchReserveLeads = (
  token: string,
  accountId: number,
  { from, to }: Period,
  view: ReserveView,
  situation: ReserveSituation,
  page: number,
): Promise<{ items: ReserveLead[]; total: number }> =>
  postWebhook(RESERVE, token, {
    action: 'list',
    account_id: accountId,
    from,
    to,
    resposta: view === 'all' ? undefined : view,
    kanban: situation || undefined,
    page,
    page_size: PAGE_SIZE,
  });

export async function fetchReserveStats(
  token: string,
  accountId: number,
  { from, to }: Period,
): Promise<ReserveStats> {
  const { stats } = await postWebhook<{ stats: ReserveStats }>(RESERVE, token, {
    action: 'stats',
    account_id: accountId,
    from,
    to,
  });
  return stats;
}
