import React from 'react';
import { Text, View } from 'react-native';

import i18n from '@/i18n';
import { useTailwind } from '@/theme/useTailwind';

import { DASH, formatDateTime } from '../shared/data/format';
import { Badge, CardAction } from '../shared/ui/data-display';
import { CATEGORY_TONE, needsFollowUp, type CsatReview } from './data/csat';

interface CsatCardProps {
  review: CsatReview;
  isSaving: boolean;
  onToggleStatus: () => void;
  onOpenNote: () => void;
}

export const customerLabel = (review: CsatReview) =>
  review.customer_name || i18n.t('CSAT.ANONYMOUS');

const joined = (parts: (string | null | undefined)[]) => parts.filter(Boolean).join(' · ');

export const CsatCard = ({ review, isSaving, onToggleStatus, onOpenNote }: CsatCardProps) => {
  const tailwind = useTailwind();
  const isResolved = review.status === 'resolvido';
  const secondary = 'text-cxs leading-[18px] font-inter-420-20 text-gray-900';
  const reference = joined([
    review.protocol ? i18n.t('CSAT.PROTOCOL', { value: review.protocol }) : null,
    review.service_order_id
      ? i18n.t('CSAT.SERVICE_ORDER', { value: review.service_order_id })
      : null,
  ]);
  const place = joined([review.neighborhood, review.city]);

  return (
    <View style={tailwind.style('mx-4 rounded-[13px] bg-white p-4')}>
      <View style={tailwind.style('flex-row items-start justify-between gap-3')}>
        <Text
          style={tailwind.style('flex-1 text-base leading-[22px] font-inter-580-24 text-gray-950')}>
          {customerLabel(review)}
        </Text>
        <Badge
          tone={review.category ? CATEGORY_TONE[review.category] : 'neutral'}
          label={i18n.t('CSAT.RATING', { value: review.rating ?? DASH })}
        />
      </View>
      <Text style={tailwind.style('mt-1', secondary)}>
        {joined([formatDateTime(review.created_at), review.technician_name])}
      </Text>
      <Text
        style={tailwind.style(
          'mt-3 text-base leading-[22px] font-inter-420-20',
          review.customer_comment ? 'text-gray-950' : 'text-gray-900',
        )}>
        {review.customer_comment || i18n.t('CSAT.NO_COMMENT')}
      </Text>
      <View style={tailwind.style('mt-3 gap-0.5')}>
        {[review.subject, place, reference].map(line =>
          line ? (
            <Text key={line} style={tailwind.style(secondary)}>
              {line}
            </Text>
          ) : null,
        )}
      </View>
      {review.comentario ? (
        <View style={tailwind.style('mt-3 rounded-[10px] bg-gray-100 px-3 py-2.5')}>
          <Text style={tailwind.style('text-xs leading-[16px] font-inter-medium-24 text-gray-900')}>
            {i18n.t('CSAT.NOTE')}
          </Text>
          <Text
            style={tailwind.style('mt-0.5 text-md leading-[20px] font-inter-420-20 text-gray-950')}>
            {review.comentario}
          </Text>
        </View>
      ) : null}
      {isResolved ? (
        <View style={tailwind.style('mt-3')}>
          <Badge tone="success" label={i18n.t('CSAT.RESOLVED')} />
        </View>
      ) : null}
      <View style={tailwind.style('mt-4 flex-row gap-2')}>
        <CardAction
          label={i18n.t(review.comentario ? 'CSAT.EDIT_NOTE' : 'CSAT.ADD_NOTE')}
          onPress={onOpenNote}
          isDisabled={isSaving}
        />
        {isResolved || needsFollowUp(review) ? (
          <CardAction
            label={i18n.t(isResolved ? 'CSAT.REOPEN' : 'CSAT.RESOLVE')}
            onPress={onToggleStatus}
            isPrimary={!isResolved}
            isBusy={isSaving}
          />
        ) : null}
      </View>
    </View>
  );
};
