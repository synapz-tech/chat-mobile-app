import type { BackofficeError } from '../../shared/data/client';

// Copy of `META_ADS_ACCOUNTS` and `META_ADS_ADMIN_ACCOUNTS` of the web
// Backoffice: opening the funnel to an account there needs a change here.
const FUNNEL_ACCOUNTS: readonly number[] = [41];
const FUNNEL_ADMIN_ACCOUNTS: readonly number[] = [4];

/** `funnel` = numbers with investment; `reserve` = leads only, without money. */
export type TrackerMode = 'funnel' | 'reserve';

export function canUseFunnel(accountId: number, isAdmin: boolean): boolean {
  return (
    FUNNEL_ACCOUNTS.includes(accountId) || (isAdmin && FUNNEL_ADMIN_ACCOUNTS.includes(accountId))
  );
}

const RESERVE_CODES = ['funnel_not_enabled', 'money_forbidden'];

/** Any other failure keeps the funnel and shows the error: never the numbers of another source. */
export const isReserveAnswer = (error: BackofficeError) => RESERVE_CODES.includes(error.code);
