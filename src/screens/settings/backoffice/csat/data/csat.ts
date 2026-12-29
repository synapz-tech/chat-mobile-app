import { BackofficeError, postWebhook } from '../../shared/data/client';
import { cleanComment } from '../../shared/data/free-text';
import { presetPeriod, type Period } from '../../shared/data/period';
import type { Tone } from '../../shared/ui/data-display';

export type CsatCategory = 'promotor' | 'neutro' | 'detrator';
export type CsatStatus = 'pendente' | 'resolvido';

export interface CsatReview {
  id: number;
  created_at: string;
  customer_name?: string | null;
  technician_name?: string | null;
  neighborhood?: string | null;
  city?: string | null;
  subject?: string | null;
  customer_comment?: string | null;
  service_order_id?: string | null;
  protocol?: string | null;
  rating: number | null;
  category: CsatCategory | null;
  status: CsatStatus;
  /** Internal note of the team. */
  comentario?: string | null;
}

export interface CsatStats {
  total: number;
  media: number;
  promotores: number;
  neutros: number;
  detratores: number;
  /** Everyone in the period, whatever the filters. */
  technicians?: string[];
}

interface CsatPage {
  items: CsatReview[];
  total: number;
}

/** Which reviews are listed. It opens on what the team has to call back about. */
export interface CsatView {
  status: CsatStatus | '';
  category: CsatCategory | '';
}

export const INITIAL_VIEW: CsatView = { status: 'pendente', category: 'detrator' };
export const STATUSES: CsatStatus[] = ['pendente', 'resolvido'];
export const CATEGORIES: CsatCategory[] = ['detrator', 'neutro', 'promotor'];

export interface CsatFilters {
  technician: string;
  period: Period;
}

const DEFAULT_DAYS = 30;
export const defaultFilters = (): CsatFilters => ({
  technician: '',
  period: presetPeriod(DEFAULT_DAYS),
});

export function countFilters({ technician, period }: CsatFilters): number {
  const initial = defaultFilters().period;
  const isOtherPeriod = period.from !== initial.from || period.to !== initial.to;
  return (technician ? 1 : 0) + (isOtherPeriod ? 1 : 0);
}

export function belongsTo(review: CsatReview, { status, category }: CsatView): boolean {
  return (!category || review.category === category) && (!status || review.status === status);
}

/** Promoters need no call back; everyone else does, unrated included. */
export const needsFollowUp = ({ category }: CsatReview) => category !== 'promotor';

export const CATEGORY_TONE: Record<CsatCategory, Tone> = {
  promotor: 'success',
  neutro: 'warning',
  detrator: 'danger',
};

const ROUTE = 'csat-atendimento';
export const PAGE_SIZE = 25;

/** Never without the period: the API would read the whole history. */
const scope = (accountId: number, { technician, period }: CsatFilters) => ({
  account_id: accountId,
  from: period.from,
  to: period.to,
  technician_name: technician || undefined,
});

const NO_REVIEWS: CsatPage = { items: [], total: 0 };
const NO_STATS: CsatStats = { total: 0, media: 0, promotores: 0, neutros: 0, detratores: 0 };

/** Without any review in the period the workflow stops at the query and answers 200 with no body. */
const orWhenEmpty =
  <Value>(value: Value) =>
  (error: unknown): Value => {
    if (error instanceof BackofficeError && error.code === 'empty_response') return value;
    throw error;
  };

export function fetchReviews(
  token: string,
  accountId: number,
  filters: CsatFilters,
  view: CsatView,
  page: number,
): Promise<CsatPage> {
  return postWebhook<CsatPage>(ROUTE, token, {
    action: 'list',
    ...scope(accountId, filters),
    status: view.status || undefined,
    category: view.category || undefined,
    page,
    page_size: PAGE_SIZE,
  }).catch(orWhenEmpty(NO_REVIEWS));
}

/** Without the view, so the summary stays the same while switching between them. */
export async function fetchStats(
  token: string,
  accountId: number,
  filters: CsatFilters,
): Promise<CsatStats> {
  const { stats } = await postWebhook<{ stats: CsatStats }>(ROUTE, token, {
    action: 'stats',
    ...scope(accountId, filters),
  }).catch(orWhenEmpty({ stats: NO_STATS }));
  return stats;
}

export async function saveStatus(
  token: string,
  accountId: number,
  id: number,
  status: CsatStatus,
): Promise<CsatReview> {
  const { item } = await postWebhook<{ item: CsatReview }>(ROUTE, token, {
    action: 'update_status',
    account_id: accountId,
    id,
    status,
  });
  return item;
}

/** An empty note is sent on purpose: here it erases the stored one. */
export async function saveNote(
  token: string,
  accountId: number,
  id: number,
  note: string,
): Promise<CsatReview> {
  const { item } = await postWebhook<{ item: CsatReview }>(ROUTE, token, {
    action: 'update_comment',
    account_id: accountId,
    id,
    comentario: cleanComment(note),
  });
  return item;
}
