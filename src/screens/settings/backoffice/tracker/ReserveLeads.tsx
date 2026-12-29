import React, { useState } from 'react';
import { View } from 'react-native';

import i18n from '@/i18n';
import { useTailwind } from '@/theme/useTailwind';

import type { Period } from '../shared/data/period';
import { ChipRow } from '../shared/ui/controls';
import { PagedListView } from '../shared/ui/paged-list-view';
import type { BackofficeSession } from '../shared/use-backoffice-session';
import { useOpenConversation } from '../shared/use-open-conversation';
import { usePagedList } from '../shared/use-paged-list';
import { LeadCard } from './LeadCard';
import {
  fetchReserveLeads,
  PAGE_SIZE,
  type ReserveSituation,
  type ReserveView,
} from './data/client';
import { reserveLeadView, type LeadView } from './data/lead-view';

interface ReserveLeadsProps {
  session: BackofficeSession;
  period: Period;
  situation: ReserveSituation;
  header: React.ReactElement;
  onClearFilters?: () => void;
}

const keyOf = (lead: LeadView) => lead.key;

export const ReserveLeads = (props: ReserveLeadsProps) => {
  const tailwind = useTailwind();
  const { session, period, situation, header, onClearFilters } = props;
  const { token, accountId, isReady } = session;
  const [view, setView] = useState<ReserveView>('all');
  const { openingKey, openConversation } = useOpenConversation();

  const list = usePagedList<LeadView, null>({
    queryKey: JSON.stringify([accountId, period, situation, view]),
    enabled: isReady,
    pageSize: PAGE_SIZE,
    keyOf,
    fetchPage: async page => {
      const { items, total } = await fetchReserveLeads(
        token,
        accountId,
        period,
        view,
        situation,
        page,
      );
      return { items: items.map(reserveLeadView), total, meta: null };
    },
  });

  return (
    <PagedListView
      list={list}
      keyOf={keyOf}
      extraData={openingKey}
      emptyText={i18n.t('TRACKER.EMPTY')}
      onClearFilters={onClearFilters}
      header={
        <View>
          {header}
          <View style={tailwind.style('pb-3')}>
            <ChipRow
              accessibilityLabel={i18n.t('TRACKER.REPLY_LABEL')}
              options={[
                { value: 'all', label: i18n.t('BACKOFFICE.ALL') },
                { value: 'sem_resposta', label: i18n.t('TRACKER.NO_REPLY') },
                { value: 'com_resposta', label: i18n.t('TRACKER.WITH_REPLY') },
              ]}
              value={view}
              onChange={setView}
            />
          </View>
        </View>
      }
      renderItem={lead => (
        <LeadCard
          lead={lead}
          isOpening={openingKey === lead.key}
          onOpenConversation={() => {
            if (lead.conversationId !== null) openConversation(lead.key, lead.conversationId);
          }}
        />
      )}
    />
  );
};
