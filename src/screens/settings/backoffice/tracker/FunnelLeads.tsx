import React, { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';

import type { SheetRef } from '@/components-next/common/sheet/Sheet';
import i18n from '@/i18n';
import { useTailwind } from '@/theme/useTailwind';

import { formatNumber } from '../shared/data/format';
import type { Period } from '../shared/data/period';
import { ChipRow, type Option } from '../shared/ui/controls';
import { PagedListView } from '../shared/ui/paged-list-view';
import type { BackofficeSession } from '../shared/use-backoffice-session';
import { useOpenConversation } from '../shared/use-open-conversation';
import { usePagedList } from '../shared/use-paged-list';
import { LeadCard } from './LeadCard';
import { TimelineSheet } from './TimelineSheet';
import {
  fetchFunnelLeads,
  PAGE_SIZE,
  type FunnelLeadFilters,
  type FunnelView,
} from './data/client';
import { funnelLeadView, type LeadView } from './data/lead-view';
import type { FunnelLead, FunnelLeadsMeta } from './data/types';

interface FunnelLeadsProps {
  session: BackofficeSession;
  period: Period;
  filters: FunnelLeadFilters;
  isClinic: boolean;
  header: React.ReactElement;
  onMeta: (meta: FunnelLeadsMeta) => void;
  onClearFilters?: () => void;
}

const keyOf = (lead: FunnelLead) => String(lead.touch_id);

const withCount = (label: string, count: number | null | undefined) =>
  typeof count === 'number' ? `${label} (${formatNumber(count)})` : label;

export const FunnelLeads = (props: FunnelLeadsProps) => {
  const tailwind = useTailwind();
  const { session, period, filters, isClinic, header, onMeta, onClearFilters } = props;
  const { token, accountId, isReady } = session;
  const [view, setView] = useState<FunnelView>('all');
  const [selected, setSelected] = useState<LeadView | null>(null);
  const timelineSheet = useRef<SheetRef>(null);
  const { openingKey, openConversation } = useOpenConversation();

  const list = usePagedList<FunnelLead, FunnelLeadsMeta>({
    queryKey: JSON.stringify([accountId, period, filters, view]),
    enabled: isReady,
    pageSize: PAGE_SIZE,
    keyOf,
    fetchPage: async page => {
      const { items, total, ...meta } = await fetchFunnelLeads(
        token,
        accountId,
        period,
        view,
        filters,
        page,
      );
      return { items, total, meta };
    },
  });

  useEffect(() => {
    if (list.meta) onMeta(list.meta);
  }, [list.meta, onMeta]);

  // While a new filter loads, the chips keep the numbers of the period.
  const [counts, setCounts] = useState<{ key: string; meta: FunnelLeadsMeta } | null>(null);
  const periodKey = JSON.stringify([accountId, period]);
  if (list.meta && counts?.meta !== list.meta) setCounts({ key: periodKey, meta: list.meta });
  const meta = counts?.key === periodKey ? counts.meta : null;

  const options: Option<FunnelView>[] = [
    { value: 'all', label: i18n.t('BACKOFFICE.ALL') },
    // Without the Chat the API ignores this filter, so it would list everyone.
    ...(meta && !meta.chat_fields && view !== 'no_reply'
      ? []
      : [
          {
            value: 'no_reply' as const,
            label: withCount(i18n.t('TRACKER.NO_REPLY'), meta?.counts?.no_reply),
          },
        ]),
    {
      value: 'needs_stage',
      label: withCount(i18n.t('TRACKER.NEEDS_STAGE'), meta?.counts?.needs_stage),
    },
  ];

  const isChatOff = meta !== null && !meta.chat_fields;
  const chatNotice = isChatOff
    ? [
        i18n.t(meta.chat_limit_hit ? 'TRACKER.NOTICE.TOO_MANY' : 'TRACKER.NOTICE.CHAT_OFF'),
        // The API ignores these two filters here and lists everyone.
        view === 'no_reply' || filters.assigneeId ? i18n.t('TRACKER.NOTICE.FILTER_OFF') : null,
      ]
        .filter(Boolean)
        .join(' ')
    : null;

  return (
    <>
      <PagedListView
        list={list}
        keyOf={keyOf}
        extraData={`${openingKey}|${isClinic}`}
        emptyText={i18n.t('TRACKER.EMPTY')}
        onClearFilters={onClearFilters}
        header={
          <View>
            {header}
            <View style={tailwind.style('pb-3')}>
              <ChipRow
                accessibilityLabel={i18n.t('TRACKER.REPLY_LABEL')}
                options={options}
                value={view}
                onChange={setView}
              />
            </View>
            {chatNotice ? (
              <View style={tailwind.style('mx-4 mb-3 rounded-[13px] bg-amber-100 p-4')}>
                <Text
                  style={tailwind.style('text-sm leading-[19px] font-inter-420-20 text-amber-900')}>
                  {chatNotice}
                </Text>
              </View>
            ) : null}
          </View>
        }
        renderItem={item => {
          const lead = funnelLeadView(item, isClinic);
          return (
            <LeadCard
              lead={lead}
              isOpening={openingKey === lead.key}
              onOpenConversation={() => {
                if (lead.conversationId !== null) openConversation(lead.key, lead.conversationId);
              }}
              onOpenTimeline={() => {
                setSelected(lead);
                timelineSheet.current?.present();
              }}
            />
          );
        }}
      />
      <TimelineSheet
        ref={timelineSheet}
        lead={selected}
        isClinic={isClinic}
        onDismiss={() => setSelected(null)}
      />
    </>
  );
};
