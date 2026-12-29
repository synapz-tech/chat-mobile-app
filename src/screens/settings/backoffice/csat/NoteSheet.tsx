import React, { forwardRef, useState } from 'react';
import { Text, View } from 'react-native';

import type { SheetRef } from '@/components-next/common/sheet/Sheet';
import i18n from '@/i18n';
import { useTailwind } from '@/theme/useTailwind';

import { cleanComment } from '../shared/data/free-text';
import { CommentField, SaveButton, SheetFrame } from '../shared/ui/sheets';
import { customerLabel } from './CsatCard';
import type { CsatReview } from './data/csat';

interface NoteSheetProps {
  review: CsatReview | null;
  isSaving: boolean;
  saveError: string | null;
  onSave: (note: string) => void;
}

const NoteForm = ({
  review,
  isSaving,
  saveError,
  onSave,
}: NoteSheetProps & { review: CsatReview }) => {
  const tailwind = useTailwind();
  const saved = review.comentario ?? '';
  const [note, setNote] = useState(saved);
  return (
    <View>
      <Text style={tailwind.style('text-[19px] leading-[25px] font-inter-580-24 text-gray-950')}>
        {customerLabel(review)}
      </Text>
      {review.customer_comment ? (
        <Text style={tailwind.style('mt-1 text-md leading-[21px] font-inter-420-20 text-gray-900')}>
          {review.customer_comment}
        </Text>
      ) : null}
      <View style={tailwind.style('mt-6')}>
        <CommentField
          label={i18n.t('CSAT.NOTE')}
          value={note}
          onChange={setNote}
          placeholder={i18n.t('CSAT.NOTE_PLACEHOLDER')}
          hint={saved ? i18n.t('BACKOFFICE.EMPTY_ERASES') : undefined}
          isDisabled={isSaving}
        />
      </View>
      <SaveButton
        isEnabled={cleanComment(note) !== saved.trim()}
        isSaving={isSaving}
        error={saveError}
        onPress={() => onSave(note)}
      />
    </View>
  );
};

export const NoteSheet = forwardRef<SheetRef, NoteSheetProps & { onDismiss: () => void }>(
  ({ onDismiss, ...props }, ref) => (
    <SheetFrame ref={ref} title={i18n.t('CSAT.NOTE')} onDismiss={onDismiss}>
      {props.review ? <NoteForm key={props.review.id} {...props} review={props.review} /> : null}
    </SheetFrame>
  ),
);
NoteSheet.displayName = 'NoteSheet';
