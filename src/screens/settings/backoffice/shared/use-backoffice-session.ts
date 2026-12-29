import { useAppSelector } from '@/hooks';
import {
  selectAccessToken,
  selectCurrentUserAccount,
  selectCurrentUserAccountId,
} from '@/store/auth/authSelectors';

export interface BackofficeSession {
  token: string;
  accountId: number;
  isAdmin: boolean;
  isReady: boolean;
}

export function useBackofficeSession(): BackofficeSession {
  const token = useAppSelector(selectAccessToken) ?? '';
  const accountId = Number(useAppSelector(selectCurrentUserAccountId) ?? 0);
  const account = useAppSelector(selectCurrentUserAccount);
  return {
    token,
    accountId,
    isAdmin: account?.role === 'administrator',
    isReady: Boolean(token && accountId),
  };
}
