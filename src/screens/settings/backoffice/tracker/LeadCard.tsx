import React from 'react';
import { Text, View } from 'react-native';

import i18n from '@/i18n';
import { useTailwind } from '@/theme/useTailwind';

import { formatDateTime } from '../shared/data/format';
import { Badge, CardAction } from '../shared/ui/data-display';
import type { LeadView } from './data/lead-view';

interface LeadCardProps {
  lead: LeadView;
  isOpening: boolean;
  onOpenConversation: () => void;
  /** Only the funnel has a timeline. */
  onOpenTimeline?: () => void;
}

export const LeadCard = ({
  lead,
  isOpening,
  onOpenConversation,
  onOpenTimeline,
}: LeadCardProps) => {
  const tailwind = useTailwind();
  const secondary = 'text-cxs leading-[18px] font-inter-420-20 text-gray-900';
  const hasConversation = lead.conversationId !== null;
  const lines = [
    lead.ad ? i18n.t('TRACKER.AD', { name: lead.ad }) : null,
    lead.campaign ? i18n.t('TRACKER.CAMPAIGN', { name: lead.campaign }) : null,
    lead.lossReason ? i18n.t('TRACKER.LOSS_REASON', { reason: lead.lossReason }) : null,
    lead.assignee ? i18n.t('TRACKER.OWNER', { name: lead.assignee }) : null,
  ].filter(Boolean);

  return (
    <View style={tailwind.style('mx-4 rounded-[13px] bg-white p-4')}>
      <View style={tailwind.style('flex-row items-start justify-between gap-3')}>
        <Text
          style={tailwind.style('flex-1 text-base leading-[22px] font-inter-580-24 text-gray-950')}>
          {lead.title}
        </Text>
        {lead.value ? (
          <Text style={tailwind.style('text-md leading-[22px] font-inter-medium-24 text-gray-950')}>
            {lead.value}
          </Text>
        ) : null}
      </View>
      <Text style={tailwind.style(secondary)}>{formatDateTime(lead.arrivedAt)}</Text>
      <View style={tailwind.style('mt-3 flex-row flex-wrap gap-2')}>
        <Badge label={lead.stage.label} tone={lead.stage.tone} />
        {lead.replied === false ? (
          <Badge label={i18n.t('TRACKER.NO_REPLY')} tone="warning" />
        ) : null}
      </View>
      <View style={tailwind.style('mt-3 gap-0.5')}>
        {lines.map(line => (
          <Text key={line} numberOfLines={2} style={tailwind.style(secondary)}>
            {line}
          </Text>
        ))}
      </View>
      {lead.message ? (
        <View style={tailwind.style('mt-3 rounded-[10px] bg-gray-100 px-3 py-2.5')}>
          <Text
            numberOfLines={3}
            style={tailwind.style('text-md leading-[20px] font-inter-420-20 text-gray-950')}>
            {lead.message}
          </Text>
        </View>
      ) : null}
      {hasConversation ? (
        <View style={tailwind.style('mt-4 flex-row gap-2')}>
          {onOpenTimeline ? (
            <CardAction label={i18n.t('TRACKER.TIMELINE')} onPress={onOpenTimeline} />
          ) : null}
          <CardAction
            label={i18n.t('BACKOFFICE.OPEN_CONVERSATION')}
            onPress={onOpenConversation}
            isPrimary
            isBusy={isOpening}
          />
        </View>
      ) : null}
    </View>
  );
};
