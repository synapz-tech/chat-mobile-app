import React from 'react';
import { Pressable, Text, View } from 'react-native';

import i18n from '@/i18n';
import { useTailwind } from '@/theme/useTailwind';

import { formatDateTime, formatNumber } from '../shared/data/format';
import { Badge, CardAction, toneText } from '../shared/ui/data-display';
import { isReviewed, knownVerdict, scoreTone, VERDICT_TONE, type QaReview } from './data/qa';

interface QaCardProps {
  review: QaReview;
  target: number;
  isOpening: boolean;
  onOpenDetail: () => void;
  onOpenConversation: () => void;
}

export const agentName = (review: QaReview) => review.agente_nome || i18n.t('QA.NO_AGENT');

export const Score = ({ value, target }: { value: number | undefined; target: number }) => {
  const tailwind = useTailwind();
  return (
    <Text
      accessibilityLabel={i18n.t('QA.SCORE_OF', { value: formatNumber(value, 1) })}
      style={tailwind.style(
        'text-[22px] leading-[28px] font-inter-580-24',
        toneText(scoreTone(value, target)),
      )}>
      {formatNumber(value, 1)}
    </Text>
  );
};

export const ReviewBadges = ({ review }: { review: QaReview }) => {
  const tailwind = useTailwind();
  const verdict = knownVerdict(review.veredito);
  const violations = review.violacoes?.length ?? 0;
  return (
    <View style={tailwind.style('flex-row flex-wrap gap-2')}>
      {verdict ? (
        <Badge tone={VERDICT_TONE[verdict]} label={i18n.t(`QA.VERDICT.${verdict}`)} />
      ) : null}
      {violations > 0 ? (
        <Badge tone="danger" label={i18n.t('QA.VIOLATION_COUNT', { count: violations })} />
      ) : null}
      {isReviewed(review) ? <Badge tone="info" label={i18n.t('QA.REVIEWED')} /> : null}
    </View>
  );
};

export const QaCard = (props: QaCardProps) => {
  const tailwind = useTailwind();
  const { review, target, isOpening, onOpenDetail, onOpenConversation } = props;
  return (
    <View style={tailwind.style('mx-4 rounded-[13px] bg-white p-4')}>
      <Pressable onPress={onOpenDetail} accessibilityRole="button">
        <View style={tailwind.style('flex-row items-start justify-between gap-3')}>
          <View style={tailwind.style('flex-1')}>
            <Text
              style={tailwind.style('text-base leading-[22px] font-inter-580-24 text-gray-950')}>
              {agentName(review)}
            </Text>
            <Text style={tailwind.style('text-cxs leading-[18px] font-inter-420-20 text-gray-900')}>
              {`#${review.conversation_id} · ${formatDateTime(review.resolved_at ?? review.evaluated_at)}`}
            </Text>
          </View>
          <Score value={review.nota} target={target} />
        </View>
        <View style={tailwind.style('mt-3')}>
          <ReviewBadges review={review} />
        </View>
        {review.resumo ? (
          <Text
            numberOfLines={4}
            style={tailwind.style('mt-3 text-md leading-[21px] font-inter-420-20 text-gray-950')}>
            {review.resumo}
          </Text>
        ) : null}
      </Pressable>
      <View style={tailwind.style('mt-4 flex-row gap-2')}>
        <CardAction
          label={i18n.t('BACKOFFICE.OPEN_CONVERSATION')}
          onPress={onOpenConversation}
          isBusy={isOpening}
        />
        <CardAction
          label={i18n.t(isReviewed(review) ? 'QA.SEE_REVIEW' : 'QA.REVIEW')}
          onPress={onOpenDetail}
          isPrimary={!isReviewed(review)}
        />
      </View>
    </View>
  );
};
