import React from 'react';
import { Pressable, Text, View } from 'react-native';

import i18n from '@/i18n';
import { useTailwind } from '@/theme/useTailwind';

import { formatMoney } from '../shared/data/format';
import { Badge, CardAction } from '../shared/ui/data-display';
import { LEVEL_TONE, STATUS_TONE } from './data/queue';
import type { RetentionItem } from './data/types';

interface RetentionCardProps {
  item: RetentionItem;
  isOpening: boolean;
  /** Only worth showing when the list mixes customers in different situations. */
  showStatus: boolean;
  onOpenDetail: () => void;
  onOpenConversation?: () => void;
}

export const planLabel = (item: RetentionItem) =>
  item.plano_valor
    ? i18n.t('RETENTION.PER_MONTH', { value: formatMoney(item.plano_valor) })
    : i18n.t('RETENTION.NO_PLAN');

export const customerName = (item: RetentionItem) =>
  item.cliente_nome || i18n.t('RETENTION.ANONYMOUS');

export const RetentionCard = (props: RetentionCardProps) => {
  const tailwind = useTailwind();
  const { item, isOpening, showStatus, onOpenDetail, onOpenConversation } = props;

  return (
    <View style={tailwind.style('mx-4 rounded-[13px] bg-white p-4')}>
      <Pressable
        onPress={onOpenDetail}
        accessibilityRole="button"
        accessibilityHint={i18n.t('RETENTION.OPEN_DETAIL')}>
        <View style={tailwind.style('flex-row items-start justify-between gap-3')}>
          <Text
            numberOfLines={2}
            style={tailwind.style(
              'flex-1 text-base leading-[22px] font-inter-580-24 text-gray-950',
            )}>
            {customerName(item)}
          </Text>
          {item.nivel ? (
            <Badge
              tone={LEVEL_TONE[item.nivel]}
              label={i18n.t('RETENTION.LEVEL_SCORE', {
                level: i18n.t(`RETENTION.LEVEL.${item.nivel}`),
                score: item.score,
              })}
            />
          ) : null}
        </View>
        <Text
          style={tailwind.style('mt-1 text-md leading-[20px] font-inter-medium-24 text-gray-900')}>
          {planLabel(item)}
        </Text>
        {item.narrativa ? (
          <Text
            numberOfLines={3}
            style={tailwind.style('mt-2 text-md leading-[21px] font-inter-420-20 text-gray-950')}>
            {item.narrativa}
          </Text>
        ) : null}
        {showStatus ? (
          <View style={tailwind.style('mt-3')}>
            <Badge
              tone={STATUS_TONE[item.status_retencao]}
              label={i18n.t(`RETENTION.STATUS.${item.status_retencao}`)}
            />
          </View>
        ) : null}
      </Pressable>
      <View style={tailwind.style('mt-4 flex-row gap-2')}>
        {onOpenConversation ? (
          <CardAction
            label={i18n.t('BACKOFFICE.OPEN_CONVERSATION')}
            onPress={onOpenConversation}
            isBusy={isOpening}
          />
        ) : null}
        <CardAction label={i18n.t('RETENTION.HANDLE')} onPress={onOpenDetail} isPrimary />
      </View>
    </View>
  );
};
