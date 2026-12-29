import React, { useRef, useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';

import type { SheetRef } from '@/components-next/common/sheet/Sheet';
import i18n from '@/i18n';
import { useTailwind } from '@/theme/useTailwind';
import { useTabBarHeight } from '@/utils';

import { formatDuration, formatNumber } from '../shared/data/format';
import { matchPreset, periodLabel, presetPeriod } from '../shared/data/period';
import { PeriodField } from '../shared/ui/controls';
import { Badge, DetailRows, StatGrid } from '../shared/ui/data-display';
import {
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  ScreenFrame,
  SectionTitle,
} from '../shared/ui/layout';
import { FilterSheet } from '../shared/ui/sheets';
import { useBackofficeSession } from '../shared/use-backoffice-session';
import { useRemote } from '../shared/use-remote';
import {
  fetchAgents,
  fetchSummary,
  SMALL_SAMPLE,
  TIMINGS,
  type AgentMetrics,
  type MetricsSummary,
} from './data/metrics';

const DEFAULT_DAYS = 30;

const Summary = ({ summary, period }: { summary: MetricsSummary; period: string }) => {
  const tailwind = useTailwind();
  const { cards, contadores } = summary;
  const counters = [
    { key: 'UNATTENDED', value: contadores.sem_atendimento },
    { key: 'UNANSWERED', value: contadores.sem_resposta },
    { key: 'OUT_OF_HOURS', value: contadores.fora_do_horario },
  ];
  const withoutHours = summary.caixas_sem_horario ?? [];

  return (
    <View>
      <SectionTitle>{i18n.t('METRICS.NOW')}</SectionTitle>
      <StatGrid
        stats={[
          {
            key: 'waiting',
            label: i18n.t('METRICS.WAITING'),
            value: formatNumber(contadores.aguardando_agora),
            tone: contadores.aguardando_agora > 0 ? 'warning' : undefined,
          },
          {
            key: 'serving',
            label: i18n.t('METRICS.SERVING'),
            value: formatNumber(contadores.em_atendimento),
          },
        ]}
      />
      <SectionTitle>{i18n.t('METRICS.TYPICAL_TIME', { period })}</SectionTitle>
      <StatGrid
        stats={TIMINGS.flatMap(timing => {
          const card = cards[timing];
          return card
            ? [
                {
                  key: timing,
                  label: i18n.t(`METRICS.TIMING.${timing}`),
                  value: formatDuration(card.mediana_seg),
                  hint: i18n.t(`METRICS.SAMPLE.${timing}`, {
                    count: formatNumber(card.quantidade),
                  }),
                },
              ]
            : [];
        })}
      />
      <Text
        style={tailwind.style('mx-4 mt-2 text-xs leading-[17px] font-inter-420-20 text-gray-900')}>
        {i18n.t('METRICS.EXPLANATION')}
      </Text>
      <SectionTitle>{i18n.t('METRICS.IN_PERIOD', { period })}</SectionTitle>
      <Card style="py-1.5">
        <DetailRows
          rows={counters.map(({ key, value }) => ({
            label: i18n.t(`METRICS.${key}`),
            value: formatNumber(value),
          }))}
        />
      </Card>
      {withoutHours.length > 0 ? (
        <View style={tailwind.style('mx-4 mt-3 rounded-[13px] bg-amber-100 p-4')}>
          <Text style={tailwind.style('text-sm leading-[19px] font-inter-420-20 text-amber-900')}>
            {i18n.t('METRICS.WITHOUT_HOURS', {
              names: withoutHours.map(inbox => inbox.nome).join(', '),
            })}
          </Text>
        </View>
      ) : null}
    </View>
  );
};

const AgentCard = ({ agent }: { agent: AgentMetrics }) => {
  const tailwind = useTailwind();
  const conversations = agent.fila.quantidade;
  return (
    <Card style="pb-1.5">
      <View style={tailwind.style('mb-1 flex-row items-start justify-between gap-3')}>
        <View style={tailwind.style('flex-1')}>
          <Text style={tailwind.style('text-base leading-[22px] font-inter-580-24 text-gray-950')}>
            {agent.user_nome}
          </Text>
          <Text style={tailwind.style('text-cxs leading-[18px] font-inter-420-20 text-gray-900')}>
            {i18n.t('METRICS.CONVERSATIONS', { count: formatNumber(conversations) })}
          </Text>
        </View>
        {conversations < SMALL_SAMPLE ? <Badge label={i18n.t('METRICS.SMALL_SAMPLE')} /> : null}
      </View>
      <DetailRows
        rows={TIMINGS.flatMap(timing => {
          const value = agent[timing];
          return value
            ? [
                {
                  label: i18n.t(`METRICS.TIMING.${timing}`),
                  value: formatDuration(value.mediana_seg),
                },
              ]
            : [];
        })}
      />
    </Card>
  );
};

export default function MetricsScreen(): JSX.Element {
  const tailwind = useTailwind();
  const tabBarHeight = useTabBarHeight();
  const { token, accountId, isAdmin, isReady } = useBackofficeSession();
  const [period, setPeriod] = useState(() => presetPeriod(DEFAULT_DAYS));
  const [draft, setDraft] = useState(period);
  const filterSheet = useRef<SheetRef>(null);

  const queryKey = JSON.stringify([accountId, period]);
  const enabled = isReady && isAdmin;
  const summary = useRemote({
    queryKey,
    enabled,
    load: () => fetchSummary(token, accountId, period),
  });
  const agents = useRemote({
    queryKey,
    enabled,
    load: () => fetchAgents(token, accountId, period),
  });

  const apply = (next: typeof period) => {
    setPeriod(next);
    filterSheet.current?.dismiss();
  };
  const reload = () => {
    summary.reload();
    agents.reload();
  };

  const renderAgents = () => {
    if (agents.error) return <ErrorState error={agents.error} onRetry={agents.reload} />;
    if (!agents.data) return <LoadingState />;
    if (agents.data.length === 0) return <EmptyState title={i18n.t('METRICS.EMPTY')} />;
    return (
      <View style={tailwind.style('gap-3')}>
        {agents.data.map(agent => (
          <AgentCard key={agent.user_id ?? agent.user_nome} agent={agent} />
        ))}
      </View>
    );
  };

  const renderContent = () => {
    if (summary.error) return <ErrorState error={summary.error} onRetry={reload} />;
    if (!summary.data) return <LoadingState />;
    return (
      <>
        <Summary summary={summary.data} period={periodLabel(period)} />
        <SectionTitle>{i18n.t('METRICS.BY_AGENT')}</SectionTitle>
        {renderAgents()}
      </>
    );
  };

  return (
    <ScreenFrame
      title={i18n.t('METRICS.TITLE')}
      activeFilters={matchPreset(period) === DEFAULT_DAYS ? 0 : 1}
      onFilter={() => {
        setDraft(period);
        filterSheet.current?.present();
      }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: tabBarHeight + 16 }}
        refreshControl={
          <RefreshControl
            refreshing={summary.isLoading && !!summary.data}
            onRefresh={reload}
            tintColor={tailwind.color('text-gray-900')}
          />
        }>
        {renderContent()}
      </ScrollView>
      <FilterSheet
        ref={filterSheet}
        onApply={() => apply(draft)}
        onClear={() => apply(presetPeriod(DEFAULT_DAYS))}>
        <PeriodField value={draft} onChange={setDraft} />
      </FilterSheet>
    </ScreenFrame>
  );
}
