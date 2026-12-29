import { useState } from 'react';

import type { Period } from '../shared/data/period';
import type { BackofficeSession } from '../shared/use-backoffice-session';
import { useRemote, type Remote } from '../shared/use-remote';
import { fetchMetrics } from './data/client';
import { canUseFunnel, isReserveAnswer, type TrackerMode } from './data/mode';
import type { FunnelMetrics } from './data/types';

interface TrackerModeState {
  /** `null` until the first answer says which source the account uses. */
  mode: TrackerMode | null;
  metrics: Remote<FunnelMetrics>;
}

/**
 * The first answer of the funnel decides the source of the numbers. Once the
 * account falls to the reserve, the funnel is not asked again.
 */
export function useTrackerMode(session: BackofficeSession, period: Period): TrackerModeState {
  const { token, accountId, isAdmin, isReady } = session;
  const [decided, setDecided] = useState<{ accountId: number; mode: TrackerMode } | null>(null);
  const known = decided?.accountId === accountId ? decided.mode : null;
  const isCandidate = canUseFunnel(accountId, isAdmin);

  const metrics = useRemote({
    queryKey: JSON.stringify([accountId, period]),
    enabled: isReady && isCandidate && known !== 'reserve',
    load: () => fetchMetrics(token, accountId, period),
  });

  if (!isReady) return { mode: null, metrics };
  if (!isCandidate) return { mode: 'reserve', metrics };
  if (known !== 'reserve' && (metrics.data || metrics.error)) {
    // Another failure keeps the funnel on screen while the person tries again,
    // and the next answer may still say "reserve".
    const isReserve = metrics.error !== null && isReserveAnswer(metrics.error);
    const mode: TrackerMode = isReserve ? 'reserve' : 'funnel';
    if (mode !== known) setDecided({ accountId, mode });
    return { mode, metrics };
  }
  return { mode: known, metrics };
}
