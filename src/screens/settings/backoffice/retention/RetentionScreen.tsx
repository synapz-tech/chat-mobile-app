import React, { useRef, useState } from 'react';
import { Text, View } from 'react-native';

import type { SheetRef } from '@/components-next/common/sheet/Sheet';
import i18n from '@/i18n';
import { useTailwind } from '@/theme/useTailwind';

import { formatMoney, formatNumber } from '../shared/data/format';
import { ChipRow, OptionGroup, PeriodField } from '../shared/ui/controls';
import { StatGrid } from '../shared/ui/data-display';
import { ScreenFrame } from '../shared/ui/layout';
import { PagedListView } from '../shared/ui/paged-list-view';
import { FilterSheet } from '../shared/ui/sheets';
import { useBackofficeSession } from '../shared/use-backoffice-session';
import { useDetailSheet } from '../shared/use-detail-sheet';
import { useOpenConversation } from '../shared/use-open-conversation';
import { usePagedList } from '../shared/use-paged-list';
import { RetentionCard } from './RetentionCard';
import { TreatmentSheet } from './TreatmentSheet';
import { fetchQueue, PAGE_SIZE, saveTreatment } from './data/client';
import {
  belongsTo,
  countSheetFilters,
  DEFAULT_FILTERS,
  LEVELS,
  STATUSES,
  type RetentionFilters,
  type Treatment,
} from './data/queue';
import type { RetentionItem, RetentionStats, RetentionStatus, RiskLevel } from './data/types';

const keyOf = (item: RetentionItem) => item.cliente_key;

const QueueHeader = ({ total, stats }: { total: number; stats: RetentionStats | null }) => {
  const tailwind = useTailwind();
  if (!stats) return <View style={tailwind.style('h-3')} />;
  return (
    <View style={tailwind.style('pb-4 pt-3')}>
      <StatGrid
        stats={[
          { key: 'total', label: i18n.t('RETENTION.IN_LIST'), value: formatNumber(total) },
          {
            key: 'revenue',
            label: i18n.t('RETENTION.REVENUE_AT_RISK'),
            value: formatMoney(stats.receita_em_risco),
          },
        ]}
      />
      <Text
        style={tailwind.style('mx-4 mt-3 text-cxs leading-[18px] font-inter-420-20 text-gray-900')}>
        {i18n.t('RETENTION.ALL_STATUSES', {
          high: formatNumber(stats.alto),
          medium: formatNumber(stats.medio),
          radar: formatNumber(stats.radar),
        })}
      </Text>
    </View>
  );
};

export default function RetentionScreen(): JSX.Element {
  const tailwind = useTailwind();
  const { token, accountId, isReady } = useBackofficeSession();
  const { openingKey, openContact } = useOpenConversation();
  const [filters, setFilters] = useState<RetentionFilters>(DEFAULT_FILTERS);
  const [draft, setDraft] = useState<RetentionFilters>(DEFAULT_FILTERS);
  const [isSaving, setIsSaving] = useState(false);
  const detail = useDetailSheet(keyOf);
  const filterSheet = useRef<SheetRef>(null);
  const currentFilters = useRef(filters);
  currentFilters.current = filters;

  const list = usePagedList<RetentionItem, RetentionStats>({
    queryKey: JSON.stringify([accountId, filters]),
    enabled: isReady,
    pageSize: PAGE_SIZE,
    keyOf,
    fetchPage: async page => {
      const { queue, stats, total_filtrado } = await fetchQueue(token, accountId, filters, page);
      return { items: queue, total: total_filtrado, meta: stats };
    },
    fetchHeader: async () => {
      const { stats, total_filtrado } = await fetchQueue(token, accountId, filters, 1, 1);
      return { total: total_filtrado, meta: stats };
    },
  });

  const applyFilters = (next: RetentionFilters) => {
    setFilters(next);
    filterSheet.current?.dismiss();
  };

  const save = async (treatment: Treatment) => {
    const { selected } = detail;
    if (!selected || isSaving) return;
    setIsSaving(true);
    detail.clearError();
    try {
      const item = await saveTreatment(token, accountId, selected.cliente_key, treatment);
      list.applyUpdate(item, belongsTo(item, currentFilters.current));
      list.refreshHeader();
      detail.onSaved(item);
    } catch (error) {
      detail.onFailed(selected, error);
    } finally {
      setIsSaving(false);
    }
  };

  const statusOptions = [
    ...STATUSES.map(status => ({
      value: status as RetentionStatus | '',
      label: i18n.t(`RETENTION.STATUS.${status}`),
    })),
    { value: '' as const, label: i18n.t('BACKOFFICE.ALL') },
  ];

  return (
    <ScreenFrame
      title={i18n.t('RETENTION.TITLE')}
      activeFilters={countSheetFilters(filters)}
      onFilter={() => {
        setDraft(filters);
        filterSheet.current?.present();
      }}>
      <View style={tailwind.style('py-1')}>
        <ChipRow
          accessibilityLabel={i18n.t('RETENTION.STATUS_LABEL')}
          options={statusOptions}
          value={filters.status}
          onChange={status => setFilters(current => ({ ...current, status }))}
        />
      </View>
      <PagedListView
        list={list}
        keyOf={keyOf}
        extraData={openingKey}
        header={<QueueHeader total={list.total} stats={list.meta} />}
        emptyText={i18n.t('RETENTION.EMPTY')}
        onClearFilters={
          countSheetFilters(filters) > 0
            ? () => setFilters({ ...DEFAULT_FILTERS, status: filters.status })
            : undefined
        }
        renderItem={item => (
          <RetentionCard
            item={item}
            isOpening={openingKey === item.cliente_key}
            showStatus={!filters.status}
            onOpenDetail={() => detail.open(item)}
            onOpenConversation={
              item.contact_id
                ? () => openContact(item.cliente_key, item.contact_id as number)
                : undefined
            }
          />
        )}
      />

      <FilterSheet
        ref={filterSheet}
        onApply={() => applyFilters({ ...draft, status: filters.status })}
        onClear={() => applyFilters({ ...DEFAULT_FILTERS, status: filters.status })}>
        <OptionGroup
          title={i18n.t('RETENTION.LEVEL_LABEL')}
          options={[
            { value: '' as RiskLevel | '', label: i18n.t('RETENTION.LEVEL_DEFAULT') },
            ...LEVELS.map(level => ({ value: level, label: i18n.t(`RETENTION.LEVEL.${level}`) })),
          ]}
          value={draft.level}
          onChange={level => setDraft(current => ({ ...current, level }))}
        />
        <PeriodField
          isOptional
          value={draft.period}
          onChange={period => setDraft(current => ({ ...current, period }))}
        />
      </FilterSheet>
      <TreatmentSheet
        ref={detail.sheet}
        item={detail.selected}
        isSaving={isSaving}
        saveError={detail.saveError}
        onSave={save}
        onDismiss={detail.onDismiss}
      />
    </ScreenFrame>
  );
}
