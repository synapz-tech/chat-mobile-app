import React, { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';

import type { SheetRef } from '@/components-next/common/sheet/Sheet';
import i18n from '@/i18n';
import { useTailwind } from '@/theme/useTailwind';

import { DASH, formatNumber } from '../shared/data/format';
import { periodLabel } from '../shared/data/period';
import { ChipRow, OptionGroup, PeriodField, Segmented } from '../shared/ui/controls';
import { SplitBar, StatGrid } from '../shared/ui/data-display';
import { Card, ScreenFrame } from '../shared/ui/layout';
import { PagedListView } from '../shared/ui/paged-list-view';
import { FilterSheet } from '../shared/ui/sheets';
import { useBackofficeSession } from '../shared/use-backoffice-session';
import { useDetailSheet } from '../shared/use-detail-sheet';
import { useOpenConversation } from '../shared/use-open-conversation';
import { usePagedList } from '../shared/use-paged-list';
import { useRemote } from '../shared/use-remote';
import { QaCard } from './QaCard';
import { ReviewSheet, type ReviewChange } from './ReviewSheet';
import {
  belongsTo,
  countFilters,
  defaultFilters,
  fetchReviews,
  fetchStats,
  mergeAgents,
  PAGE_SIZE,
  saveComment,
  saveStatus,
  scoreTone,
  SECTORS,
  targetOf,
  VERDICT_TONE,
  VERDICTS,
  type AgentOption,
  type QaFilters,
  type QaReview,
  type QaSector,
  type QaStats,
  type QaVerdict,
  type QaView,
} from './data/qa';

const keyOf = (review: QaReview) => String(review.conversation_id);

const Summary = ({ stats, period }: { stats: QaStats | null; period: string }) => {
  const tailwind = useTailwind();
  const target = targetOf(stats);
  const hasReviews = !!stats && stats.total > 0;
  return (
    <View style={tailwind.style('gap-2 pb-4 pt-3')}>
      <Text style={tailwind.style('mx-4 text-cxs leading-[18px] font-inter-420-20 text-gray-900')}>
        {period}
      </Text>
      <StatGrid
        stats={[
          {
            key: 'average',
            label: i18n.t('QA.AVERAGE'),
            value: hasReviews ? formatNumber(stats.nota_media, 1) : DASH,
            hint: i18n.t(hasReviews && stats.nota_media >= target ? 'QA.ON_TARGET' : 'QA.TARGET', {
              value: formatNumber(target, 1),
            }),
            tone: hasReviews ? scoreTone(stats.nota_media, target) : undefined,
          },
          {
            key: 'pending',
            label: i18n.t('QA.PENDING_REVIEW'),
            value: formatNumber(stats?.pendentes),
            hint: stats ? i18n.t('QA.OF_TOTAL', { count: formatNumber(stats.total) }) : undefined,
          },
        ]}
      />
      {hasReviews ? (
        <Card>
          <SplitBar
            segments={VERDICTS.map(verdict => ({
              key: verdict,
              label: i18n.t(`QA.VERDICT.${verdict}`),
              value: stats.by_veredito[verdict] ?? 0,
              tone: VERDICT_TONE[verdict],
            }))}
          />
          {stats.com_violacoes > 0 ? (
            <Text
              style={tailwind.style(
                'mt-3 text-sm leading-[18px] font-inter-medium-24 text-ruby-900',
              )}>
              {i18n.t('QA.WITH_VIOLATIONS', { count: stats.com_violacoes })}
            </Text>
          ) : null}
        </Card>
      ) : null}
    </View>
  );
};

export default function QaScreen(): JSX.Element {
  const tailwind = useTailwind();
  const { token, accountId, isAdmin, isReady } = useBackofficeSession();
  const { openingKey, openConversation } = useOpenConversation();
  const [sector, setSector] = useState<QaSector>('suporte');
  const [view, setView] = useState<QaView>('pendente');
  const [filters, setFilters] = useState<QaFilters>(defaultFilters);
  const [draft, setDraft] = useState<QaFilters>(filters);
  const [agents, setAgents] = useState<AgentOption[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const detail = useDetailSheet(keyOf);
  const filterSheet = useRef<SheetRef>(null);
  const currentView = useRef(view);
  currentView.current = view;

  const isEnabled = isReady && isAdmin;
  const list = usePagedList<QaReview, null>({
    queryKey: JSON.stringify([accountId, sector, filters, view]),
    enabled: isEnabled,
    pageSize: PAGE_SIZE,
    keyOf,
    fetchPage: async page => {
      const { items, total } = await fetchReviews(token, accountId, sector, filters, view, page);
      return { items, total, meta: null };
    },
  });
  const stats = useRemote<QaStats>({
    queryKey: JSON.stringify([accountId, sector, filters]),
    enabled: isEnabled,
    load: () => fetchStats(token, accountId, sector, filters),
  });

  useEffect(() => setAgents([]), [accountId, sector]);
  useEffect(() => setAgents(known => mergeAgents(known, stats.data)), [stats.data]);

  const changeSector = (next: QaSector) => {
    setSector(next);
    // Each sector has its own team: an agent of the other one would empty the list.
    setFilters(current => ({ ...current, agentId: '' }));
  };

  const applyFilters = (next: QaFilters) => {
    setFilters(next);
    filterSheet.current?.dismiss();
  };

  const refresh = () => {
    list.refresh();
    stats.reload();
  };

  const save = async ({ comment, status }: ReviewChange) => {
    const { selected } = detail;
    if (!selected || isSaving) return;
    setIsSaving(true);
    detail.clearError();
    const id = selected.conversation_id;
    const apply = (item: QaReview) => {
      detail.update(item);
      list.applyUpdate(item, belongsTo(item, currentView.current));
    };
    try {
      if (comment !== undefined) apply(await saveComment(token, accountId, id, comment));
      if (status) {
        apply(await saveStatus(token, accountId, id, status));
        stats.reload();
      }
      detail.onSaved(selected);
    } catch (error) {
      detail.onFailed(selected, error);
    } finally {
      setIsSaving(false);
    }
  };

  const activeFilters = countFilters(filters);
  const target = targetOf(stats.data);
  const viewOptions: { value: QaView; label: string }[] = [
    { value: 'pendente', label: i18n.t('QA.VIEWS.PENDING') },
    { value: 'revisada', label: i18n.t('QA.VIEWS.REVIEWED') },
    { value: '', label: i18n.t('BACKOFFICE.ALL_FEMININE') },
  ];

  return (
    <ScreenFrame
      title={i18n.t('QA.TITLE')}
      activeFilters={activeFilters}
      onFilter={() => {
        setDraft(filters);
        filterSheet.current?.present();
      }}>
      <View style={tailwind.style('gap-2 pb-1 pt-1')}>
        <Segmented
          accessibilityLabel={i18n.t('QA.SECTOR_LABEL')}
          options={SECTORS.map(value => ({ value, label: i18n.t(`QA.SECTOR.${value}`) }))}
          value={sector}
          onChange={changeSector}
        />
        <ChipRow
          accessibilityLabel={i18n.t('QA.VIEW_LABEL')}
          options={viewOptions}
          value={view}
          onChange={setView}
        />
      </View>
      <PagedListView
        list={list}
        keyOf={keyOf}
        extraData={`${openingKey}|${target}`}
        onRefresh={refresh}
        header={
          list.status === 'error' ? null : (
            <Summary stats={stats.data} period={periodLabel(filters.period)} />
          )
        }
        emptyText={i18n.t(view === 'pendente' ? 'QA.EMPTY_PENDING' : 'QA.EMPTY')}
        onClearFilters={activeFilters > 0 ? () => setFilters(defaultFilters()) : undefined}
        renderItem={review => (
          <QaCard
            review={review}
            target={target}
            isOpening={openingKey === keyOf(review)}
            onOpenConversation={() => openConversation(keyOf(review), review.conversation_id)}
            onOpenDetail={() => detail.open(review)}
          />
        )}
      />

      <FilterSheet
        ref={filterSheet}
        onApply={() => applyFilters(draft)}
        onClear={() => applyFilters(defaultFilters())}>
        <PeriodField
          value={draft.period}
          onChange={period => setDraft(current => ({ ...current, period }))}
        />
        <OptionGroup
          title={i18n.t('QA.VERDICT_LABEL')}
          options={[
            { value: '' as QaVerdict | '', label: i18n.t('BACKOFFICE.ALL') },
            ...VERDICTS.map(value => ({ value, label: i18n.t(`QA.VERDICT.${value}`) })),
          ]}
          value={draft.verdict}
          onChange={verdict => setDraft(current => ({ ...current, verdict }))}
        />
        {agents.length > 0 ? (
          <OptionGroup
            title={i18n.t('QA.AGENT')}
            options={[{ value: '', label: i18n.t('BACKOFFICE.ALL') }, ...agents]}
            value={draft.agentId}
            onChange={agentId => setDraft(current => ({ ...current, agentId }))}
          />
        ) : null}
      </FilterSheet>
      <ReviewSheet
        ref={detail.sheet}
        review={detail.selected}
        sector={sector}
        target={target}
        isSaving={isSaving}
        saveError={detail.saveError}
        onSave={save}
        onDismiss={detail.onDismiss}
      />
    </ScreenFrame>
  );
}
