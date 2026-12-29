import React, { forwardRef, useState } from 'react';
import { Text, View } from 'react-native';

import { Button } from '@/components-next';
import type { SheetRef } from '@/components-next/common/sheet/Sheet';
import i18n from '@/i18n';
import { useTailwind } from '@/theme/useTailwind';

import { cleanComment } from '../shared/data/free-text';
import { formatDateTime, formatNumber } from '../shared/data/format';
import { Badge, MeterRow, type Tone } from '../shared/ui/data-display';
import { CommentField, SaveError, SheetFrame } from '../shared/ui/sheets';
import { agentName, ReviewBadges, Score } from './QaCard';
import {
  CRITERIA,
  isReviewed,
  MAX_SCORE,
  tagLabel,
  type QaReview,
  type QaSector,
  type QaStepStatus,
} from './data/qa';

export interface ReviewChange {
  /** Only when it differs from what is stored. */
  comment?: string;
  status?: 'pendente' | 'revisada';
}

interface ReviewSheetProps {
  review: QaReview | null;
  sector: QaSector;
  target: number;
  isSaving: boolean;
  saveError: string | null;
  onSave: (change: ReviewChange) => void;
}

const Block = ({ title, children }: { title: string; children: React.ReactNode }) => {
  const tailwind = useTailwind();
  return (
    <View style={tailwind.style('mt-6 border-t border-t-gray-200 pt-5')}>
      <Text
        accessibilityRole="header"
        style={tailwind.style('mb-2 text-base leading-[22px] font-inter-580-24 text-gray-950')}>
        {title}
      </Text>
      {children}
    </View>
  );
};

const Paragraph = ({ children }: { children: string }) => {
  const tailwind = useTailwind();
  return (
    <Text style={tailwind.style('text-md leading-[21px] font-inter-420-20 text-gray-950')}>
      {children}
    </Text>
  );
};

const Points = ({ title, points }: { title: string; points: string[] | undefined }) => {
  const tailwind = useTailwind();
  if (!points?.length) return null;
  return (
    <Block title={title}>
      <View style={tailwind.style('gap-2')}>
        {points.map((point, index) => (
          <View key={`${index}-${point}`} style={tailwind.style('flex-row gap-2.5')}>
            <View style={tailwind.style('mt-2 h-[5px] w-[5px] rounded-full bg-gray-800')} />
            <View style={tailwind.style('flex-1')}>
              <Paragraph>{point}</Paragraph>
            </View>
          </View>
        ))}
      </View>
    </Block>
  );
};

const STEP_TONE: Record<QaStepStatus, Tone> = {
  feito: 'success',
  nao_feito: 'danger',
  nao_aplicavel: 'neutral',
  nao_verificavel: 'neutral',
};

const Process = ({ review }: { review: QaReview }) => {
  const tailwind = useTailwind();
  const steps = review.checklist ?? [];
  if (steps.length === 0 && !review.resumo_processo) return null;
  return (
    <Block
      title={
        review.diretriz_titulo
          ? i18n.t('QA.PROCESS_NAME', { name: review.diretriz_titulo })
          : i18n.t('QA.PROCESS')
      }>
      {review.aderencia_pct !== undefined ? (
        <MeterRow
          label={i18n.t('QA.ADHERENCE')}
          valueLabel={`${formatNumber(review.aderencia_pct)}%`}
          value={review.aderencia_pct}
          max={100}
        />
      ) : null}
      {review.resumo_processo ? <Paragraph>{review.resumo_processo}</Paragraph> : null}
      {steps.map((step, index) => {
        const isKnown = step.status in STEP_TONE;
        return (
          <View
            key={step.id}
            style={tailwind.style('gap-1.5 py-3', index > 0 ? 'border-t border-t-gray-200' : '')}>
            <Paragraph>{step.texto}</Paragraph>
            {isKnown ? (
              <Badge
                tone={STEP_TONE[step.status as QaStepStatus]}
                label={i18n.t(`QA.STEP.${step.status}`)}
              />
            ) : null}
          </View>
        );
      })}
    </Block>
  );
};

const ReviewContent = (props: ReviewSheetProps & { review: QaReview }) => {
  const tailwind = useTailwind();
  const { review, sector, target, isSaving, saveError, onSave } = props;
  const saved = review.review_comment ?? '';
  const [comment, setComment] = useState(saved);
  const cleaned = cleanComment(comment);
  const isChanged = cleaned !== saved.trim();
  const reviewed = isReviewed(review);
  const tags = [...new Set(review.tags ?? [])];

  return (
    <View>
      <View style={tailwind.style('flex-row items-start justify-between gap-3')}>
        <View style={tailwind.style('flex-1')}>
          <Text
            style={tailwind.style('text-[19px] leading-[25px] font-inter-580-24 text-gray-950')}>
            {agentName(review)}
          </Text>
          <Text style={tailwind.style('text-cxs leading-[18px] font-inter-420-20 text-gray-900')}>
            {`#${review.conversation_id} · ${formatDateTime(review.resolved_at ?? review.evaluated_at)}`}
          </Text>
        </View>
        <Score value={review.nota} target={target} />
      </View>
      <View style={tailwind.style('mb-3 mt-3')}>
        <ReviewBadges review={review} />
      </View>
      {review.resumo ? <Paragraph>{review.resumo}</Paragraph> : null}

      <Points title={i18n.t('QA.VIOLATIONS')} points={review.violacoes} />
      <Points title={i18n.t('QA.NEGATIVES')} points={review.pontos_negativos} />
      <Points title={i18n.t('QA.POSITIVES')} points={review.pontos_positivos} />
      {tags.length > 0 ? (
        <Block title={i18n.t('QA.TOPICS')}>
          <View style={tailwind.style('flex-row flex-wrap gap-2')}>
            {tags.map(tag => (
              <Badge key={tag} label={tagLabel(tag)} />
            ))}
          </View>
        </Block>
      ) : null}
      <Block title={i18n.t('QA.CRITERIA_TITLE')}>
        {CRITERIA[sector].map(criterion => {
          const score = review[`subnota_${criterion}`];
          return (
            <MeterRow
              key={criterion}
              label={i18n.t(`QA.CRITERIA.${criterion}`)}
              valueLabel={formatNumber(score, 1)}
              value={score ?? 0}
              max={MAX_SCORE}
            />
          );
        })}
      </Block>
      <Process review={review} />

      <View style={tailwind.style('mt-6 gap-3 border-t border-t-gray-200 pt-5')}>
        <CommentField
          label={i18n.t('QA.COMMENT')}
          value={comment}
          onChange={setComment}
          placeholder={i18n.t('QA.COMMENT_PLACEHOLDER')}
          hint={saved ? i18n.t('BACKOFFICE.EMPTY_ERASES') : undefined}
          isDisabled={isSaving}
        />
        <SaveError error={saveError} />
        {isChanged ? (
          <Button
            variant="secondary"
            text={i18n.t('QA.SAVE_COMMENT')}
            handlePress={() => onSave({ comment: cleaned })}
            disabled={isSaving}
          />
        ) : null}
        <Button
          variant={reviewed ? 'secondary' : 'primary'}
          text={i18n.t(reviewed ? 'QA.MARK_PENDING' : 'QA.MARK_REVIEWED')}
          handlePress={() =>
            onSave({
              comment: isChanged ? cleaned : undefined,
              status: reviewed ? 'pendente' : 'revisada',
            })
          }
          disabled={isSaving}
          isLoading={isSaving}
        />
      </View>
    </View>
  );
};

export const ReviewSheet = forwardRef<SheetRef, ReviewSheetProps & { onDismiss: () => void }>(
  ({ onDismiss, ...props }, ref) => (
    <SheetFrame ref={ref} title={i18n.t('QA.DETAIL_TITLE')} onDismiss={onDismiss}>
      {props.review ? (
        <ReviewContent key={props.review.conversation_id} {...props} review={props.review} />
      ) : null}
    </SheetFrame>
  ),
);
ReviewSheet.displayName = 'ReviewSheet';
