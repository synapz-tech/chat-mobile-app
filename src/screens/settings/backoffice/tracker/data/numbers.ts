import type { FunnelMetrics, FunnelRow } from './types';

/** ISO 4217 "no currency": the code for a value that came without one. */
const NO_CURRENCY = 'XXX';

/**
 * Investment of the period, or `null` when nobody knows it: no Meta account,
 * currencies mixed, or a zero that was never read.
 */
export function knownSpend({ currency, totals, health }: FunnelMetrics): number | null {
  if (totals.spend === null || totals.spend === undefined || !currency) return null;
  return totals.spend === 0 && !health?.spend_last_ok_at ? null : totals.spend;
}

export interface Money {
  value: number;
  currency: string;
}

/**
 * Revenue of the period in one currency. The API sends it per month. Without a
 * Meta account it comes in `other_currency`; two currencies are never added.
 */
export function periodRevenue(metrics: FunnelMetrics): Money | null {
  const { currency, totals, features, health } = metrics;
  const inPeriod = (monthly: number) => Math.round(monthly * features.value_months * 100) / 100;
  if (currency) {
    return typeof totals.revenue === 'number'
      ? { value: inPeriod(totals.revenue), currency }
      : null;
  }
  if (!health || health.warnings.includes('mixed_currency') || totals.revenue !== null) return null;
  const real = (totals.other_currency ?? []).filter(item => item.currency !== NO_CURRENCY);
  return real.length === 1
    ? { value: inPeriod(real[0].revenue), currency: real[0].currency }
    : null;
}

/** Biggest investment first; unknown investment last, by leads. */
export function sortCampaigns(rows: FunnelRow[]): FunnelRow[] {
  return [...rows].sort(
    (a, b) => (b.spend ?? -1) - (a.spend ?? -1) || b.conversations - a.conversations,
  );
}

const STALE = ['spend_stale', 'funnel_stale', 'ixc_stale', 'reconnect_needed'];

export type MetricsNotice = 'STALE' | 'SHARED_ACCOUNT' | 'MIXED_CURRENCY';

/** Why a number is old or missing, in the words of the screen. */
export function metricsNotices({ health }: FunnelMetrics): MetricsNotice[] {
  const warnings = health?.warnings ?? [];
  const notices: MetricsNotice[] = [];
  if (warnings.some(warning => STALE.includes(warning))) notices.push('STALE');
  if (warnings.includes('shared_ad_account')) notices.push('SHARED_ACCOUNT');
  if (warnings.includes('mixed_currency')) notices.push('MIXED_CURRENCY');
  return notices;
}
