import React from 'react';
import { Text, View } from 'react-native';

import i18n from '@/i18n';
import { useTailwind } from '@/theme/useTailwind';

import { formatMoney, formatNumber } from '../shared/data/format';
import { DayBars, MeterRow, StatGrid, type Stat } from '../shared/ui/data-display';
import { Card, EmptyState, SectionTitle } from '../shared/ui/layout';
import { SourceCard } from './SourceCard';
import { knownSpend, metricsNotices, periodRevenue, sortCampaigns } from './data/numbers';
import type { FunnelMetrics, FunnelRow, StepKey } from './data/types';

const stepLabel = (key: StepKey, isClinic: boolean) =>
  i18n.t(`TRACKER.STEP.${key === 'sales' && isClinic ? 'sales_clinic' : key}`);

const Notices = ({ metrics }: { metrics: FunnelMetrics }) => {
  const tailwind = useTailwind();
  return (
    <>
      {metricsNotices(metrics).map(notice => (
        <View key={notice} style={tailwind.style('mx-4 mb-2 rounded-[13px] bg-amber-100 p-4')}>
          <Text style={tailwind.style('text-sm leading-[19px] font-inter-420-20 text-amber-900')}>
            {i18n.t(`TRACKER.NOTICE.${notice}`)}
          </Text>
        </View>
      ))}
    </>
  );
};

function moneyStats(metrics: FunnelMetrics, isClinic: boolean): Stat[] {
  const { totals, features, currency } = metrics;
  const spend = knownSpend(metrics);
  const revenue = periodRevenue(metrics);
  const stats: Stat[] = [];
  if (spend !== null && currency) {
    const cost = (value: number | null) => formatMoney(value, currency);
    stats.push(
      { key: 'spend', label: i18n.t('TRACKER.SPEND'), value: cost(spend) },
      {
        key: 'lead',
        label: i18n.t('TRACKER.COST_LEAD'),
        value: cost(totals.cost_per_conversation),
      },
    );
    if (features.qualified) {
      stats.push({
        key: 'qualified',
        label: i18n.t('TRACKER.COST_QUALIFIED'),
        value: cost(totals.cost_per_qualified),
      });
    }
    if (features.scheduled) {
      stats.push({
        key: 'scheduled',
        label: i18n.t('TRACKER.COST_SCHEDULED'),
        value: cost(totals.cost_per_scheduled),
      });
    }
    stats.push({
      key: 'sale',
      label: i18n.t(isClinic ? 'TRACKER.COST_SALE_CLINIC' : 'TRACKER.COST_SALE'),
      value: cost(totals.cac),
    });
  }
  if (revenue) {
    stats.push({
      key: 'revenue',
      label: i18n.t('TRACKER.REVENUE'),
      value: formatMoney(revenue.value, revenue.currency),
      hint:
        features.value_months > 1
          ? i18n.t('TRACKER.REVENUE_MONTHS', { count: features.value_months })
          : undefined,
    });
  }
  if (spend !== null && typeof totals.roas === 'number') {
    stats.push({
      key: 'return',
      label: i18n.t('TRACKER.RETURN'),
      value: `${formatNumber(totals.roas, 1)}x`,
    });
  }
  return stats;
}

export const FunnelNumbers = ({ metrics }: { metrics: FunnelMetrics }) => {
  const tailwind = useTailwind();
  const { totals, currency } = metrics;
  const isClinic = metrics.features.business_type === 'clinic';
  const steps = metrics.funnel?.steps ?? [];
  const campaigns = sortCampaigns(metrics.rows ?? []);
  const money = moneyStats(metrics, isClinic);
  const days = metrics.by_day ?? [];
  const salesLabel = stepLabel('sales', isClinic);
  const hasSpend = knownSpend(metrics) !== null;

  if (totals.conversations === 0 && !totals.spend) {
    return <EmptyState title={i18n.t('TRACKER.EMPTY_PERIOD')} />;
  }

  const campaignRows = (row: FunnelRow) => [
    { label: i18n.t('TRACKER.STEP.leads'), value: formatNumber(row.conversations) },
    { label: salesLabel, value: formatNumber(row.sales) },
    ...(hasSpend && currency
      ? [
          { label: i18n.t('TRACKER.SPEND'), value: formatMoney(row.spend, currency) },
          {
            label: i18n.t('TRACKER.COST_LEAD'),
            value: formatMoney(row.cost_per_conversation, currency),
          },
        ]
      : []),
  ];

  return (
    <View>
      <Notices metrics={metrics} />
      <Card>
        {steps.map(({ key, count, rate_prev }) => (
          <MeterRow
            key={key}
            label={stepLabel(key, isClinic)}
            valueLabel={
              typeof rate_prev === 'number'
                ? `${formatNumber(count)} (${formatNumber(rate_prev * 100)}%)`
                : formatNumber(count)
            }
            value={count}
            max={totals.conversations}
          />
        ))}
        <Text style={tailwind.style('mt-2 text-xs leading-[16px] font-inter-420-20 text-gray-900')}>
          {i18n.t('TRACKER.RATE_HINT')}
        </Text>
      </Card>
      {money.length > 0 ? (
        <>
          <SectionTitle>{i18n.t('TRACKER.MONEY')}</SectionTitle>
          <StatGrid stats={money} />
        </>
      ) : null}
      {days.length > 1 ? (
        <>
          <SectionTitle>{i18n.t('TRACKER.BY_DAY')}</SectionTitle>
          <Card>
            <DayBars
              label={i18n.t('TRACKER.PEAK_LEADS')}
              days={days.map(({ date, conversations }) => ({ date, value: conversations }))}
            />
          </Card>
          {totals.sales > 0 ? (
            <View style={tailwind.style('mt-2')}>
              <Card>
                <DayBars
                  label={i18n.t('TRACKER.PEAK_SALES', { name: salesLabel })}
                  days={days.map(({ date, sales }) => ({ date, value: sales }))}
                />
              </Card>
            </View>
          ) : null}
        </>
      ) : null}
      {campaigns.length > 0 || metrics.no_spend_row ? (
        <>
          <SectionTitle>{i18n.t('TRACKER.BY_CAMPAIGN')}</SectionTitle>
          <View style={tailwind.style('gap-2')}>
            {campaigns.map((row, index) => (
              <SourceCard
                key={row.id ?? index}
                title={row.name || i18n.t('TRACKER.NO_NAME', { id: row.id ?? '—' })}
                rows={campaignRows(row)}
              />
            ))}
            {metrics.no_spend_row ? (
              <SourceCard
                title={i18n.t('TRACKER.NO_SPEND_ROW')}
                rows={campaignRows(metrics.no_spend_row)}
              />
            ) : null}
          </View>
        </>
      ) : null}
    </View>
  );
};
