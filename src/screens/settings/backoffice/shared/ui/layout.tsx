import React from 'react';
import { ActivityIndicator, Pressable, StatusBar, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';

import { Button, Icon } from '@/components-next';
import i18n from '@/i18n';
import { ChevronLeft, FilterIcon } from '@/svg-icons';
import { useTailwind } from '@/theme/useTailwind';

import { errorKind, type BackofficeError, type ErrorKind } from '../data/client';

interface ScreenFrameProps {
  title: string;
  onFilter?: () => void;
  activeFilters?: number;
  children: React.ReactNode;
}

export const ScreenFrame = ({ title, onFilter, activeFilters = 0, children }: ScreenFrameProps) => {
  const tailwind = useTailwind();
  const navigation = useNavigation();
  const iconColor = tailwind.color('text-gray-950');
  const filterLabel = i18n.t('BACKOFFICE.FILTERS');

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={tailwind.style('flex-1 bg-gray-50')}>
      <StatusBar
        translucent
        backgroundColor={tailwind.color('bg-gray-50')}
        barStyle={tailwind.isDark ? 'light-content' : 'dark-content'}
      />
      <View style={tailwind.style('h-12 flex-row items-center px-2')}>
        <Pressable
          onPress={navigation.goBack}
          accessibilityRole="button"
          accessibilityLabel={i18n.t('CONVERSATION.HEADER.BACK')}
          style={tailwind.style('h-11 w-11 items-center justify-center')}>
          <Icon icon={<ChevronLeft stroke={iconColor} />} size={22} />
        </Pressable>
        <Text
          numberOfLines={1}
          accessibilityRole="header"
          style={tailwind.style(
            'flex-1 text-center text-[17px] leading-[22px] font-inter-medium-24 text-gray-950',
          )}>
          {title}
        </Text>
        {onFilter ? (
          <Pressable
            onPress={onFilter}
            accessibilityRole="button"
            accessibilityLabel={activeFilters ? `${filterLabel}, ${activeFilters}` : filterLabel}
            style={tailwind.style('h-11 w-11 items-center justify-center')}>
            <Icon icon={<FilterIcon stroke={iconColor} />} size={22} />
            {activeFilters > 0 ? (
              <View
                style={tailwind.style(
                  'absolute right-0.5 top-0.5 h-[18px] min-w-[18px] items-center justify-center rounded-full bg-blue-800 px-1',
                )}>
                <Text
                  style={tailwind.style(
                    'text-[11px] leading-[14px] font-inter-semibold-20 text-white',
                  )}>
                  {activeFilters}
                </Text>
              </View>
            ) : null}
          </Pressable>
        ) : (
          <View style={tailwind.style('w-11')} />
        )}
      </View>
      {children}
    </SafeAreaView>
  );
};

export const Card = ({ children, style = '' }: { children: React.ReactNode; style?: string }) => {
  const tailwind = useTailwind();
  return <View style={tailwind.style('mx-4 rounded-[13px] bg-white p-4', style)}>{children}</View>;
};

export const SectionTitle = ({ children }: { children: string }) => {
  const tailwind = useTailwind();
  return (
    <Text
      accessibilityRole="header"
      style={tailwind.style(
        'px-4 pb-2 pt-6 text-sm leading-[18px] font-inter-medium-24 text-gray-900',
      )}>
      {children}
    </Text>
  );
};

const ERROR_TEXT: Record<ErrorKind, string> = {
  module_off: 'MODULE_OFF',
  session: 'SESSION',
  no_access: 'NO_ACCESS',
  offline: 'OFFLINE',
  generic: 'GENERIC',
};

export const errorText = (error: BackofficeError) =>
  i18n.t(`BACKOFFICE.ERRORS.${ERROR_TEXT[errorKind(error)]}`);

export const LoadingState = () => {
  const tailwind = useTailwind();
  return (
    <View
      accessible
      accessibilityLabel={i18n.t('BACKOFFICE.LOADING')}
      style={tailwind.style('items-center py-16')}>
      <ActivityIndicator color={tailwind.color('text-gray-900')} />
    </View>
  );
};

const Message = ({ title, children }: { title: string; children?: React.ReactNode }) => {
  const tailwind = useTailwind();
  return (
    <View style={tailwind.style('items-center gap-4 px-10 py-14')}>
      <Text
        style={tailwind.style(
          'text-center text-base leading-[22px] font-inter-420-20 text-gray-900',
        )}>
        {title}
      </Text>
      {children}
    </View>
  );
};

export const ErrorState = ({ error, onRetry }: { error: BackofficeError; onRetry: () => void }) => {
  const tailwind = useTailwind();
  const isOff = errorKind(error) === 'module_off';
  return (
    <Message title={errorText(error)}>
      <View style={tailwind.style('w-52')}>
        <Button
          text={i18n.t(isOff ? 'BACKOFFICE.CHECK_AGAIN' : 'BACKOFFICE.RETRY')}
          handlePress={onRetry}
        />
      </View>
    </Message>
  );
};

export const EmptyState = ({ title, onClear }: { title: string; onClear?: () => void }) => {
  const tailwind = useTailwind();
  return (
    <Message title={title}>
      {onClear ? (
        <Pressable
          onPress={onClear}
          accessibilityRole="button"
          style={tailwind.style('min-h-[44px] justify-center px-4')}>
          <Text style={tailwind.style('text-base font-inter-medium-24 text-blue-900')}>
            {i18n.t('BACKOFFICE.CLEAR_FILTERS')}
          </Text>
        </Pressable>
      ) : null}
    </Message>
  );
};
