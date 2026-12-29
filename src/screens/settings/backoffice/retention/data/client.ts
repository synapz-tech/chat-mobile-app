import { postWebhook } from '../../shared/data/client';
import { cleanComment } from '../../shared/data/free-text';
import type { RetentionFilters, Treatment } from './queue';
import type { RetentionItem, RetentionQueueResponse } from './types';

const ROUTE = 'churn-retencao';
export const PAGE_SIZE = 20;

export function fetchQueue(
  token: string,
  accountId: number,
  { status, level, period }: RetentionFilters,
  page: number,
  pageSize = PAGE_SIZE,
): Promise<RetentionQueueResponse> {
  return postWebhook(ROUTE, token, {
    action: 'queue',
    account_id: accountId,
    status_retencao: status || undefined,
    nivel: level || undefined,
    from: period.from || undefined,
    to: period.to || undefined,
    page,
    per_page: pageSize,
  });
}

export async function saveTreatment(
  token: string,
  accountId: number,
  customerKey: string,
  { status, comment }: Treatment,
): Promise<RetentionItem> {
  const { item } = await postWebhook<{ item: RetentionItem }>(ROUTE, token, {
    action: 'update_status',
    account_id: accountId,
    cliente_key: customerKey,
    status,
    comentario: cleanComment(comment) || undefined,
  });
  return item;
}
