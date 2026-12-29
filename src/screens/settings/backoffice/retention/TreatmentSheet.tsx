import React, { forwardRef, useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import type { SheetRef } from '@/components-next/common/sheet/Sheet';
import i18n from '@/i18n';
import { useTailwind } from '@/theme/useTailwind';

import { DASH, formatDateTime, sentenceCase } from '../shared/data/format';
import { OptionGroup } from '../shared/ui/controls';
import { Badge, MeterRow } from '../shared/ui/data-display';
import { CommentField, SaveButton, SheetFrame } from '../shared/ui/sheets';
import { customerName, planLabel } from './RetentionCard';
import {
  isCommentCleared,
  isTreatmentChanged,
  lastTreatment,
  LEVEL_TONE,
  rankSignals,
  savedTreatment,
  STATUSES,
  type Treatment,
} from './data/queue';
import type { RetentionItem } from './data/types';

interface TreatmentSheetProps {
  item: RetentionItem | null;
  isSaving: boolean;
  saveError: string | null;
  onSave: (treatment: Treatment) => void;
}

const LastTreatmentNote = ({ item }: { item: RetentionItem }) => {
  const tailwind = useTailwind();
  const last = lastTreatment(item);
  const note = last
    ? i18n.t('RETENTION.LAST_TREATMENT', {
        by: last.by ?? DASH,
        date: formatDateTime(last.at),
      })
    : i18n.t('RETENTION.NO_TREATMENT');
  return (
    <Text style={tailwind.style('text-cxs leading-[18px] font-inter-420-20 text-gray-900')}>
      {last?.to ? `${note} · ${i18n.t(`RETENTION.STATUS.${last.to}`)}` : note}
    </Text>
  );
};

const RiskReasons = ({ item }: { item: RetentionItem }) => {
  const tailwind = useTailwind();
  const signals = rankSignals(item.fatores);
  const highest = signals[0]?.pontos ?? 0;
  return (
    <View style={tailwind.style('mt-8 border-t border-t-gray-200 pt-6')}>
      <Text
        accessibilityRole="header"
        style={tailwind.style('text-base leading-[22px] font-inter-580-24 text-gray-950')}>
        {i18n.t('RETENTION.REASONS')}
      </Text>
      {item.narrativa ? (
        <Text style={tailwind.style('mt-2 text-md leading-[21px] font-inter-420-20 text-gray-950')}>
          {item.narrativa}
        </Text>
      ) : null}
      <View style={tailwind.style('mt-3')}>
        {signals.map(({ sinal, detalhe, pontos }, index) => (
          <MeterRow
            key={`${sinal}-${index}`}
            label={sentenceCase(detalhe || sinal)}
            valueLabel={i18n.t('RETENTION.POINTS', { count: pontos })}
            value={pontos}
            max={highest}
          />
        ))}
        {signals.length === 0 ? (
          <Text style={tailwind.style('text-md leading-[20px] font-inter-420-20 text-gray-900')}>
            {i18n.t('RETENTION.NO_SIGNALS')}
          </Text>
        ) : null}
      </View>
    </View>
  );
};

const TreatmentForm = ({
  item,
  isSaving,
  saveError,
  onSave,
}: TreatmentSheetProps & { item: RetentionItem }) => {
  const tailwind = useTailwind();
  const saved = savedTreatment(item);
  const [draft, setDraft] = useState(saved);
  const isCleared = isCommentCleared(saved, draft);

  // A save changes the item under the same form: start again from what is stored.
  useEffect(() => {
    setDraft({ status: item.status_retencao, comment: item.comentario ?? '' });
  }, [item.status_retencao, item.comentario]);

  return (
    <View>
      <View style={tailwind.style('flex-row items-start justify-between gap-3')}>
        <Text
          style={tailwind.style(
            'flex-1 text-[19px] leading-[25px] font-inter-580-24 text-gray-950',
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
        style={tailwind.style(
          'mb-1 mt-1 text-md leading-[20px] font-inter-medium-24 text-gray-900',
        )}>
        {planLabel(item)}
      </Text>
      <LastTreatmentNote item={item} />

      <View style={tailwind.style('mt-6')}>
        <OptionGroup
          title={i18n.t('RETENTION.STATUS_LABEL')}
          options={STATUSES.map(status => ({
            value: status,
            label: i18n.t(`RETENTION.STATUS.${status}`),
          }))}
          value={draft.status}
          onChange={status => setDraft(current => ({ ...current, status }))}
        />
      </View>
      <CommentField
        label={i18n.t('BACKOFFICE.COMMENT')}
        value={draft.comment}
        onChange={comment => setDraft(current => ({ ...current, comment }))}
        placeholder={i18n.t('RETENTION.COMMENT_PLACEHOLDER')}
        hint={isCleared ? i18n.t('RETENTION.COMMENT_CLEAR_HINT') : undefined}
        isDisabled={isSaving}
      />
      <SaveButton
        isEnabled={isTreatmentChanged(saved, draft)}
        isSaving={isSaving}
        error={saveError}
        onPress={() => onSave(draft)}
      />
      <RiskReasons item={item} />
    </View>
  );
};

export const TreatmentSheet = forwardRef<SheetRef, TreatmentSheetProps & { onDismiss: () => void }>(
  ({ onDismiss, ...props }, ref) => {
    const { item } = props;
    return (
      <SheetFrame ref={ref} title={i18n.t('RETENTION.DETAIL_TITLE')} onDismiss={onDismiss}>
        {item ? <TreatmentForm key={item.cliente_key} {...props} item={item} /> : null}
      </SheetFrame>
    );
  },
);
TreatmentSheet.displayName = 'TreatmentSheet';
