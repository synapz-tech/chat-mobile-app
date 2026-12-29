import React, { useRef, useState } from 'react';
import { Text, View } from 'react-native';

import type { SheetRef } from '@/components-next/common/sheet/Sheet';
import i18n from '@/i18n';
import { useTailwind } from '@/theme/useTailwind';
import { showToast } from '@/utils/toastUtils';

import { toBackofficeError } from '../shared/data/client';
import { DASH, formatNumber } from '../shared/data/format';
import { periodLabel } from '../shared/data/period';
import { ChipRow, OptionGroup, PeriodField, Segmented } from '../shared/ui/controls';
import { SplitBar, StatGrid } from '../shared/ui/data-display';
import { Card, errorText, ScreenFrame } from '../shared/ui/layout';
import { PagedListView } from '../shared/ui/paged-list-view';
import { FilterSheet } from '../shared/ui/sheets';
import { useBackofficeSession } from '../shared/use-backoffice-session';
import { useDetailSheet } from '../shared/use-detail-sheet';
import { usePagedList } from '../shared/use-paged-list';
import { useRemote } from '../shared/use-remote';
import { CsatCard } from './CsatCard';
import { NoteSheet } from './NoteSheet';
import {
  belongsTo,
  CATEGORIES,
  countFilters,
  defaultFilters,
  fetchReviews,
  fetchStats,
  INITIAL_VIEW,
  PAGE_SIZE,
  saveNote,
  saveStatus,
  STATUSES,
  type CsatCategory,
  type CsatReview,
  type CsatStats,
  type CsatStatus,
} from './data/csat';

const keyOf = (review: CsatReview) => String(review.id);

const Summary = ({ stats, period }: { stats: CsatStats | null; period: string }) => {
  const tailwind = useTailwind();
  return (
    <View style={tailwind.style('gap-2 pb-4 pt-3')}>
      <Text style={tailwind.style('mx-4 text-cxs leading-[18px] font-inter-420-20 text-gray-900')}>
        {period}
      </Text>
      <StatGrid
        stats={[
          {
            key: 'average',
            label: i18n.t('CSAT.AVERAGE'),
            value: stats && stats.total > 0 ? formatNumber(stats.media, 1) : DASH,
          },
          { key: 'total', label: i18n.t('CSAT.TOTAL'), value: formatNumber(stats?.total) },
        ]}
      />
      {stats && stats.total > 0 ? (
        <Card>
          <SplitBar
            segments={[
              {
                key: 'detractors',
                label: i18n.t('CSAT.CATEGORY.detrator'),
                value: stats.detratores,
                tone: 'danger',
              },
              {
                key: 'neutrals',
                label: i18n.t('CSAT.CATEGORY.neutro'),
                value: stats.neutros,
                tone: 'warning',
              },
              {
                key: 'promoters',
                label: i18n.t('CSAT.CATEGORY.promotor'),
                value: stats.promotores,
                tone: 'success',
              },
            ]}
          />
        </Card>
      ) : null}
    </View>
  );
};

export default function CsatScreen(): JSX.Element {
  const tailwind = useTailwind();
  const { token, accountId, isReady } = useBackofficeSession();
  const [view, setView] = useState(INITIAL_VIEW);
  const [filters, setFilters] = useState(defaultFilters);
  const [draft, setDraft] = useState(filters);
  const [savingId, setSavingId] = useState<number | null>(null);
  const detail = useDetailSheet(keyOf);
  const filterSheet = useRef<SheetRef>(null);
  const currentView = useRef(view);
  currentView.current = view;

  const list = usePagedList<CsatReview, null>({
    queryKey: JSON.stringify([accountId, filters, view]),
    enabled: isReady,
    pageSize: PAGE_SIZE,
    keyOf,
    fetchPage: async page => {
      const { items, total } = await fetchReviews(token, accountId, filters, view, page);
      return { items, total, meta: null };
    },
  });
  const stats = useRemote<CsatStats>({
    queryKey: JSON.stringify([accountId, filters]),
    enabled: isReady,
    load: () => fetchStats(token, accountId, filters),
  });

  const refresh = () => {
    list.refresh();
    stats.reload();
  };

  const applyFilters = (next: typeof filters) => {
    setFilters(next);
    filterSheet.current?.dismiss();
  };

  const toggleStatus = async (review: CsatReview) => {
    if (savingId !== null) return;
    setSavingId(review.id);
    const isResolved = review.status === 'resolvido';
    try {
      const item = await saveStatus(
        token,
        accountId,
        review.id,
        isResolved ? 'pendente' : 'resolvido',
      );
      list.applyUpdate(item, belongsTo(item, currentView.current));
      showToast({ message: i18n.t(isResolved ? 'CSAT.REOPENED' : 'CSAT.MARKED_RESOLVED') });
    } catch (error) {
      showToast({
        message: `${i18n.t('BACKOFFICE.SAVE_ERROR')} ${errorText(toBackofficeError(error))}`,
      });
    } finally {
      setSavingId(null);
    }
  };

  const save = async (note: string) => {
    const { selected } = detail;
    if (!selected || savingId !== null) return;
    setSavingId(selected.id);
    detail.clearError();
    try {
      const item = await saveNote(token, accountId, selected.id, note);
      list.applyUpdate(item, belongsTo(item, currentView.current));
      detail.onSaved(item);
    } catch (error) {
      detail.onFailed(selected, error);
    } finally {
      setSavingId(null);
    }
  };

  const activeFilters = countFilters(filters);
  const technicians = stats.data?.technicians ?? [];

  return (
    <ScreenFrame
      title={i18n.t('CSAT.TITLE')}
      activeFilters={activeFilters}
      onFilter={() => {
        setDraft(filters);
        filterSheet.current?.present();
      }}>
      <View style={tailwind.style('gap-2 pb-1 pt-1')}>
        <Segmented<CsatStatus | ''>
          accessibilityLabel={i18n.t('CSAT.STATUS_LABEL')}
          options={[
            ...STATUSES.map(value => ({ value, label: i18n.t(`CSAT.STATUS.${value}`) })),
            { value: '', label: i18n.t('BACKOFFICE.ALL_FEMININE') },
          ]}
          value={view.status}
          onChange={status => setView(current => ({ ...current, status }))}
        />
        <ChipRow<CsatCategory | ''>
          accessibilityLabel={i18n.t('CSAT.CATEGORY_LABEL')}
          options={[
            ...CATEGORIES.map(value => ({ value, label: i18n.t(`CSAT.CATEGORY.${value}`) })),
            { value: '', label: i18n.t('BACKOFFICE.ALL') },
          ]}
          value={view.category}
          onChange={category => setView(current => ({ ...current, category }))}
        />
      </View>
      <PagedListView
        list={list}
        keyOf={keyOf}
        extraData={savingId}
        onRefresh={refresh}
        header={
          list.status === 'error' ? null : (
            <Summary stats={stats.data} period={periodLabel(filters.period)} />
          )
        }
        emptyText={i18n.t(view.status === 'pendente' ? 'CSAT.EMPTY_PENDING' : 'CSAT.EMPTY')}
        onClearFilters={activeFilters > 0 ? () => setFilters(defaultFilters()) : undefined}
        renderItem={review => (
          <CsatCard
            review={review}
            isSaving={savingId === review.id}
            onToggleStatus={() => toggleStatus(review)}
            onOpenNote={() => detail.open(review)}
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
        {technicians.length > 0 ? (
          <OptionGroup
            title={i18n.t('CSAT.TECHNICIAN')}
            options={[
              { value: '', label: i18n.t('BACKOFFICE.ALL') },
              ...technicians.map(name => ({ value: name, label: name })),
            ]}
            value={draft.technician}
            onChange={technician => setDraft(current => ({ ...current, technician }))}
          />
        ) : null}
      </FilterSheet>
      <NoteSheet
        ref={detail.sheet}
        review={detail.selected}
        isSaving={savingId !== null}
        saveError={detail.saveError}
        onSave={save}
        onDismiss={detail.onDismiss}
      />
    </ScreenFrame>
  );
}
