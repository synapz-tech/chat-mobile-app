import React from 'react';
import { View } from 'react-native';

import i18n from '@/i18n';
import { useTailwind } from '@/theme/useTailwind';

import { formatDuration, formatNumber } from '../shared/data/format';
import { DayBars, StatGrid } from '../shared/ui/data-display';
import { Card, EmptyState, SectionTitle } from '../shared/ui/layout';
import { SourceCard } from './SourceCard';
import type { ReserveStats } from './data/types';

/** Numbers without money: this source does not know the investment. */
export const ReserveNumbers = ({ stats }: { stats: ReserveStats }) => {
  const tailwind = useTailwind();
  if (stats.total === 0) return <EmptyState title={i18n.t('TRACKER.EMPTY_PERIOD')} />;
  const days = stats.by_day ?? [];

  return (
    <View>
      <StatGrid
        stats={[
          { key: 'total', label: i18n.t('TRACKER.STEP.leads'), value: formatNumber(stats.total) },
          {
            key: 'unanswered',
            label: i18n.t('TRACKER.NO_REPLY'),
            value: formatNumber(stats.sem_resposta),
            tone: stats.sem_resposta > 0 ? 'warning' : undefined,
          },
          {
            key: 'card',
            label: i18n.t('TRACKER.SITUATION.com_kanban'),
            value: formatNumber(stats.com_kanban),
          },
          {
            key: 'reply',
            label: i18n.t('TRACKER.FIRST_REPLY'),
            value: formatDuration(stats.tempo_resposta_medio_s),
          },
          {
            key: 'won',
            label: i18n.t('TRACKER.WON'),
            value: formatNumber(stats.by_status?.won),
          },
          {
            key: 'lost',
            label: i18n.t('TRACKER.LOST'),
            value: formatNumber(stats.by_status?.lost),
          },
        ]}
      />
      {days.length > 1 ? (
        <>
          <SectionTitle>{i18n.t('TRACKER.BY_DAY')}</SectionTitle>
          <Card>
            <DayBars
              label={i18n.t('TRACKER.PEAK_LEADS')}
              days={days.map(({ date, total }) => ({ date, value: total }))}
            />
          </Card>
        </>
      ) : null}
      {stats.by_ad?.length ? (
        <>
          <SectionTitle>{i18n.t('TRACKER.BY_AD')}</SectionTitle>
          <View style={tailwind.style('gap-2')}>
            {stats.by_ad.map(ad => (
              <SourceCard
                key={ad.source_id}
                title={ad.headline || i18n.t('TRACKER.NO_NAME', { id: ad.source_id || '—' })}
                rows={[
                  { label: i18n.t('TRACKER.STEP.leads'), value: formatNumber(ad.total) },
                  { label: i18n.t('TRACKER.REPLIED'), value: formatNumber(ad.respondidos) },
                  { label: i18n.t('TRACKER.WON'), value: formatNumber(ad.won) },
                  { label: i18n.t('TRACKER.LOST'), value: formatNumber(ad.lost) },
                ]}
              />
            ))}
          </View>
        </>
      ) : null}
    </View>
  );
};
