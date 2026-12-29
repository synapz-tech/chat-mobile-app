import React, { useRef, useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';

import type { SheetRef } from '@/components-next/common/sheet/Sheet';
import i18n from '@/i18n';
import { useTailwind } from '@/theme/useTailwind';
import { useTabBarHeight } from '@/utils';

import { matchPreset, periodLabel, type Period } from '../shared/data/period';
import { OptionGroup, PeriodField, Segmented } from '../shared/ui/controls';
import { ErrorState, LoadingState, ScreenFrame } from '../shared/ui/layout';
import { FilterSheet } from '../shared/ui/sheets';
import { useBackofficeSession } from '../shared/use-backoffice-session';
import { useRemote, type Remote } from '../shared/use-remote';
import { FunnelLeads } from './FunnelLeads';
import { FunnelNumbers } from './FunnelNumbers';
import { ReserveLeads } from './ReserveLeads';
import { ReserveNumbers } from './ReserveNumbers';
import {
  DEFAULT_DAYS,
  defaultPeriod,
  fetchReserveStats,
  MAX_DAYS,
  NO_FUNNEL_FILTERS,
  type FunnelLeadFilters,
  type ReserveSituation,
} from './data/client';
import { groupLabel, GROUPS } from './data/lead-view';
import type { FunnelLeadsMeta, LeadGroup } from './data/types';
import { useTrackerMode } from './use-tracker-mode';

type Tab = 'leads' | 'numbers';

interface Filters {
  period: Period;
  funnel: FunnelLeadFilters;
  situation: ReserveSituation;
}

const SITUATIONS: ReserveSituation[] = ['com_kanban', 'sem_kanban', 'open', 'won', 'lost'];

const defaultFilters = (): Filters => ({
  period: defaultPeriod(),
  funnel: NO_FUNNEL_FILTERS,
  situation: '',
});

interface NumbersPageProps<Data> {
  source: Remote<Data>;
  header: React.ReactElement;
  children: (data: Data) => React.ReactElement;
}

const NumbersPage = <Data,>({ source, header, children }: NumbersPageProps<Data>) => {
  const tailwind = useTailwind();
  const tabBarHeight = useTabBarHeight();
  const { data, error, isLoading, reload } = source;

  const renderContent = () => {
    if (error) return <ErrorState error={error} onRetry={reload} />;
    return data ? children(data) : <LoadingState />;
  };

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: tabBarHeight + 16 }}
      refreshControl={
        <RefreshControl
          refreshing={isLoading && !!data}
          onRefresh={reload}
          tintColor={tailwind.color('text-gray-900')}
        />
      }>
      {header}
      {renderContent()}
    </ScrollView>
  );
};

/** Keeps the last value the tab was opened with, so a hidden tab never loads again. */
const useWhileOpen = <Value,>(value: Value, isOpen: boolean): Value => {
  const last = useRef(value);
  if (isOpen) last.current = value;
  return last.current;
};

export default function TrackerScreen(): JSX.Element {
  const tailwind = useTailwind();
  const session = useBackofficeSession();
  const { token, accountId, isReady } = session;
  const [tab, setTab] = useState<Tab>('leads');
  const [filters, setFilters] = useState(defaultFilters);
  const [draft, setDraft] = useState(filters);
  const [leadsMeta, setLeadsMeta] = useState<FunnelLeadsMeta | null>(null);
  const filterSheet = useRef<SheetRef>(null);

  const { period, funnel, situation } = filters;
  const { mode, metrics } = useTrackerMode(session, period);
  const isClinic = metrics.data?.features.business_type === 'clinic';
  const isLeadsTab = tab === 'leads';
  const leads = useWhileOpen(filters, isLeadsTab);
  const [hasOpenedNumbers, setHasOpenedNumbers] = useState(false);
  const statsPeriod = useWhileOpen(period, !isLeadsTab);
  const stats = useRemote({
    queryKey: JSON.stringify([accountId, statsPeriod]),
    enabled: isReady && mode === 'reserve' && hasOpenedNumbers,
    load: () => fetchReserveStats(token, accountId, statsPeriod),
  });

  // The numbers only follow the period, so only it counts as a filter there.
  const leadFilters =
    mode === 'funnel' ? (funnel.group ? 1 : 0) + (funnel.assigneeId ? 1 : 0) : situation ? 1 : 0;
  const activeFilters =
    (matchPreset(period) === DEFAULT_DAYS ? 0 : 1) + (tab === 'leads' ? leadFilters : 0);

  const applyFilters = (next: Filters) => {
    setFilters(next);
    filterSheet.current?.dismiss();
  };
  const onClearFilters = activeFilters > 0 ? () => setFilters(defaultFilters()) : undefined;

  const periodText = (
    <Text
      style={tailwind.style(
        'mx-4 pb-2 pt-3 text-cxs leading-[18px] font-inter-420-20 text-gray-900',
      )}>
      {periodLabel(period)}
    </Text>
  );

  const renderLeads = () => {
    if (mode === 'funnel') {
      return (
        <FunnelLeads
          session={session}
          period={leads.period}
          filters={leads.funnel}
          isClinic={isClinic}
          header={periodText}
          onMeta={setLeadsMeta}
          onClearFilters={onClearFilters}
        />
      );
    }
    return (
      <ReserveLeads
        session={session}
        period={leads.period}
        situation={leads.situation}
        header={periodText}
        onClearFilters={onClearFilters}
      />
    );
  };

  const renderNumbers = () =>
    mode === 'funnel' ? (
      <NumbersPage source={metrics} header={periodText}>
        {data => <FunnelNumbers metrics={data} />}
      </NumbersPage>
    ) : (
      <NumbersPage source={stats} header={periodText}>
        {data => <ReserveNumbers stats={data} />}
      </NumbersPage>
    );

  // The numbers cover the list instead of replacing it: going back to the
  // leads keeps the position and costs no new request.
  const renderTabs = () => {
    if (mode === null) return <LoadingState />;
    return (
      <>
        <View
          style={tailwind.style('flex-1')}
          accessibilityElementsHidden={!isLeadsTab}
          importantForAccessibility={isLeadsTab ? 'auto' : 'no-hide-descendants'}>
          {renderLeads()}
        </View>
        {isLeadsTab ? null : (
          <View style={tailwind.style('absolute inset-0 bg-gray-50')}>{renderNumbers()}</View>
        )}
      </>
    );
  };

  const owners = (leadsMeta?.chat_fields ? leadsMeta.assignees : []).flatMap(({ id, name }) =>
    name ? [{ value: String(id), label: name }] : [],
  );
  const changeFunnel = (change: Partial<FunnelLeadFilters>) =>
    setDraft(current => ({ ...current, funnel: { ...current.funnel, ...change } }));

  return (
    <ScreenFrame
      title={i18n.t('TRACKER.TITLE')}
      activeFilters={activeFilters}
      onFilter={() => {
        setDraft(filters);
        filterSheet.current?.present();
      }}>
      <View style={tailwind.style('py-1')}>
        <Segmented<Tab>
          accessibilityLabel={i18n.t('TRACKER.TITLE')}
          options={[
            { value: 'leads', label: i18n.t('TRACKER.TABS.LEADS') },
            { value: 'numbers', label: i18n.t('TRACKER.TABS.NUMBERS') },
          ]}
          value={tab}
          onChange={next => {
            setTab(next);
            if (next === 'numbers') setHasOpenedNumbers(true);
          }}
        />
      </View>
      <View style={tailwind.style('flex-1')}>{renderTabs()}</View>

      <FilterSheet
        ref={filterSheet}
        onApply={() => applyFilters(draft)}
        onClear={() => applyFilters(defaultFilters())}>
        <PeriodField
          value={draft.period}
          maxDays={MAX_DAYS}
          onChange={next => setDraft(current => ({ ...current, period: next }))}
        />
        {tab === 'leads' && mode === 'funnel' ? (
          <OptionGroup<LeadGroup | ''>
            title={i18n.t('TRACKER.STAGE')}
            options={[
              { value: '', label: i18n.t('BACKOFFICE.ALL_FEMININE') },
              ...GROUPS.map(value => ({ value, label: groupLabel(value, isClinic) })),
            ]}
            value={draft.funnel.group}
            onChange={group => changeFunnel({ group })}
          />
        ) : null}
        {tab === 'leads' && mode === 'funnel' && owners.length > 0 ? (
          <OptionGroup
            title={i18n.t('TRACKER.OWNER_LABEL')}
            options={[{ value: '', label: i18n.t('BACKOFFICE.ALL') }, ...owners]}
            value={draft.funnel.assigneeId}
            onChange={assigneeId => changeFunnel({ assigneeId })}
          />
        ) : null}
        {tab === 'leads' && mode === 'reserve' ? (
          <OptionGroup<ReserveSituation>
            title={i18n.t('TRACKER.SITUATION_LABEL')}
            options={[
              { value: '', label: i18n.t('BACKOFFICE.ALL') },
              ...SITUATIONS.map(value => ({
                value,
                label: i18n.t(`TRACKER.SITUATION.${value}`),
              })),
            ]}
            value={draft.situation}
            onChange={next => setDraft(current => ({ ...current, situation: next }))}
          />
        ) : null}
      </FilterSheet>
    </ScreenFrame>
  );
}
