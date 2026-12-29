import React, { forwardRef } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomSheetHeader, Button } from '@/components-next';
import { Sheet, type SheetRef } from '@/components-next/common/sheet/Sheet';
import i18n from '@/i18n';
import { useTailwind } from '@/theme/useTailwind';

import { COMMENT_MAX } from '../data/free-text';

interface SheetFrameProps {
  title: string;
  children: React.ReactNode;
  onDismiss?: () => void;
}

export const SheetFrame = forwardRef<SheetRef, SheetFrameProps>(
  ({ title, children, onDismiss }, ref) => {
    const tailwind = useTailwind();
    const { bottom } = useSafeAreaInsets();
    return (
      <Sheet ref={ref} detents={[0.85]} scrollable onDismiss={onDismiss}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
          contentContainerStyle={[tailwind.style('px-4 pt-1'), { paddingBottom: bottom + 24 }]}>
          <BottomSheetHeader headerText={title} />
          <View style={tailwind.style('pt-6')}>{children}</View>
        </ScrollView>
      </Sheet>
    );
  },
);
SheetFrame.displayName = 'SheetFrame';

interface FilterSheetProps {
  children: React.ReactNode;
  onApply: () => void;
  onClear: () => void;
}

/** Choices only take effect on "apply": one request, however many changes. */
export const FilterSheet = forwardRef<SheetRef, FilterSheetProps>(
  ({ children, onApply, onClear }, ref) => {
    const tailwind = useTailwind();
    return (
      <SheetFrame ref={ref} title={i18n.t('BACKOFFICE.FILTERS')}>
        {children}
        <View style={tailwind.style('gap-2')}>
          <Button text={i18n.t('BACKOFFICE.APPLY')} handlePress={onApply} />
          <Button
            variant="secondary"
            text={i18n.t('BACKOFFICE.CLEAR_FILTERS')}
            handlePress={onClear}
          />
        </View>
      </SheetFrame>
    );
  },
);
FilterSheet.displayName = 'FilterSheet';

/** Shown inside the sheet because a toast would stay behind it. */
export const SaveError = ({ error }: { error: string | null }) => {
  const tailwind = useTailwind();
  if (!error) return null;
  return (
    <View
      accessible
      accessibilityRole="alert"
      style={tailwind.style('rounded-[10px] bg-ruby-100 px-3.5 py-3')}>
      <Text style={tailwind.style('text-sm leading-[19px] font-inter-medium-24 text-ruby-900')}>
        {error}
      </Text>
    </View>
  );
};

interface SaveButtonProps {
  isEnabled: boolean;
  isSaving: boolean;
  error: string | null;
  onPress: () => void;
}

export const SaveButton = ({ isEnabled, isSaving, error, onPress }: SaveButtonProps) => {
  const tailwind = useTailwind();
  return (
    <View style={tailwind.style('gap-3 pt-5')}>
      <SaveError error={error} />
      <View style={tailwind.style(isEnabled || isSaving ? '' : 'opacity-40')}>
        <Button
          text={i18n.t('BACKOFFICE.SAVE')}
          handlePress={onPress}
          disabled={!isEnabled || isSaving}
          isLoading={isSaving}
        />
      </View>
    </View>
  );
};

interface CommentFieldProps {
  label: string;
  value: string;
  onChange: (text: string) => void;
  placeholder: string;
  hint?: string;
  isDisabled?: boolean;
}

export const CommentField = (props: CommentFieldProps) => {
  const tailwind = useTailwind();
  const { label, value, onChange, placeholder, hint, isDisabled } = props;
  const small = 'text-xs leading-[16px] font-inter-420-20 text-gray-900';
  return (
    <View style={tailwind.style('gap-2')}>
      <Text style={tailwind.style('text-sm leading-[18px] font-inter-medium-24 text-gray-900')}>
        {label}
      </Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        editable={!isDisabled}
        multiline
        maxLength={COMMENT_MAX}
        accessibilityLabel={label}
        placeholder={placeholder}
        placeholderTextColor={tailwind.color('text-gray-800')}
        keyboardAppearance={tailwind.isDark ? 'dark' : 'light'}
        textAlignVertical="top"
        style={tailwind.style(
          'min-h-[112px] rounded-[10px] border border-gray-500 px-3.5 py-3 text-base leading-[22px] font-inter-420-20 text-gray-950',
        )}
      />
      <View style={tailwind.style('flex-row justify-between gap-4')}>
        <Text style={tailwind.style('flex-1', small)}>{hint ?? ''}</Text>
        <Text style={tailwind.style(small)}>{`${value.length}/${COMMENT_MAX}`}</Text>
      </View>
    </View>
  );
};
