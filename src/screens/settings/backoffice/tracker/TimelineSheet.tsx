import React, { forwardRef } from 'react';
import { Text, View } from 'react-native';

import type { SheetRef } from '@/components-next/common/sheet/Sheet';
import i18n from '@/i18n';
import { useTailwind } from '@/theme/useTailwind';

import { Badge } from '../shared/ui/data-display';
import { EmptyState, ErrorState, LoadingState } from '../shared/ui/layout';
import { SheetFrame } from '../shared/ui/sheets';
import { useBackofficeSession } from '../shared/use-backoffice-session';
import { useRemote } from '../shared/use-remote';
import { fetchLead } from './data/client';
import { timelineRow, type LeadView } from './data/lead-view';
import type { TimelineEvent } from './data/types';

interface TimelineProps {
  lead: LeadView;
  conversationId: number;
  isClinic: boolean;
}

const Events = ({ events, isClinic }: { events: TimelineEvent[]; isClinic: boolean }) => {
  const tailwind = useTailwind();
  const secondary = 'text-cxs leading-[18px] font-inter-420-20 text-gray-900';
  return (
    <View style={tailwind.style('mt-6')}>
      {events.map((event, index) => {
        const { title, when, details } = timelineRow(event, isClinic);
        const isLast = index === events.length - 1;
        return (
          <View
            key={`${event.kind}-${event.at}-${index}`}
            accessible
            accessibilityLabel={[title, when, ...details].join(', ')}
            style={tailwind.style('flex-row gap-3')}>
            <View style={tailwind.style('w-3 items-center')}>
              <View style={tailwind.style('mt-1.5 h-2.5 w-2.5 rounded-full bg-blue-800')} />
              {isLast ? null : <View style={tailwind.style('mt-1 w-px flex-1 bg-gray-400')} />}
            </View>
            <View style={tailwind.style('flex-1', isLast ? '' : 'pb-5')}>
              <Text
                style={tailwind.style(
                  'text-base leading-[22px] font-inter-medium-24 text-gray-950',
                )}>
                {title}
              </Text>
              <Text style={tailwind.style(secondary)}>{when}</Text>
              {details.map(detail => (
                <Text key={detail} style={tailwind.style(secondary)}>
                  {detail}
                </Text>
              ))}
            </View>
          </View>
        );
      })}
    </View>
  );
};

const Timeline = ({ lead, conversationId, isClinic }: TimelineProps) => {
  const tailwind = useTailwind();
  const { token, accountId, isReady } = useBackofficeSession();
  const { data, error, reload } = useRemote({
    queryKey: JSON.stringify([accountId, conversationId]),
    enabled: isReady,
    load: () => fetchLead(token, accountId, conversationId),
  });

  const renderEvents = () => {
    if (error) return <ErrorState error={error} onRetry={reload} />;
    if (!data) return <LoadingState />;
    const events = data.events ?? [];
    if (events.length === 0) return <EmptyState title={i18n.t('TRACKER.NO_EVENTS')} />;
    return <Events events={events} isClinic={isClinic} />;
  };

  return (
    <View>
      <Text style={tailwind.style('text-[19px] leading-[25px] font-inter-580-24 text-gray-950')}>
        {lead.title}
      </Text>
      <View style={tailwind.style('mt-2')}>
        <Badge label={lead.stage.label} tone={lead.stage.tone} />
      </View>
      {renderEvents()}
    </View>
  );
};

interface TimelineSheetProps {
  lead: LeadView | null;
  isClinic: boolean;
  onDismiss: () => void;
}

export const TimelineSheet = forwardRef<SheetRef, TimelineSheetProps>(
  ({ lead, isClinic, onDismiss }, ref) => (
    <SheetFrame ref={ref} title={i18n.t('TRACKER.TIMELINE')} onDismiss={onDismiss}>
      {lead && lead.conversationId !== null ? (
        <Timeline lead={lead} conversationId={lead.conversationId} isClinic={isClinic} />
      ) : null}
    </SheetFrame>
  ),
);
TimelineSheet.displayName = 'TimelineSheet';
