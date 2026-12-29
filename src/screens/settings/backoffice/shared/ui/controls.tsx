import React, { useState } from 'react';
import { Platform, Pressable, ScrollView, Text, View } from 'react-native';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';

import i18n from '@/i18n';
import { useTailwind } from '@/theme/useTailwind';

import { formatDay } from '../data/format';
import {
  changePeriod,
  fromDay,
  matchPreset,
  NO_PERIOD,
  PRESET_DAYS,
  presetPeriod,
  toDay,
  type Period,
} from '../data/period';

export interface Option<Value extends string = string> {
  value: Value;
  label: string;
}

const Chip = ({
  label,
  isSelected,
  onPress,
  surface,
}: {
  label: string;
  isSelected: boolean;
  onPress: () => void;
  surface: string;
}) => {
  const tailwind = useTailwind();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: isSelected }}
      hitSlop={{ top: 4, bottom: 4 }}
      style={tailwind.style(
        'min-h-[36px] justify-center rounded-full border px-4 py-2',
        isSelected ? 'border-blue-800 bg-blue-800' : `border-gray-300 ${surface}`,
      )}>
      <Text
        style={tailwind.style(
          'text-sm leading-[18px] font-inter-medium-24',
          isSelected ? 'text-white' : 'text-gray-950',
        )}>
        {label}
      </Text>
    </Pressable>
  );
};

interface ChipsProps<Value extends string> {
  options: Option<Value>[];
  value: Value;
  onChange: (value: Value) => void;
  accessibilityLabel?: string;
}

/** Quick filter above a list: one line that scrolls sideways. */
export const ChipRow = <Value extends string>(props: ChipsProps<Value>) => {
  const tailwind = useTailwind();
  const { options, value, onChange, accessibilityLabel } = props;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityRole="radiogroup"
      accessibilityLabel={accessibilityLabel}
      style={tailwind.style('flex-grow-0')}
      contentContainerStyle={tailwind.style('gap-2 px-4 py-1')}>
      {options.map(option => (
        <Chip
          key={option.value}
          label={option.label}
          isSelected={option.value === value}
          onPress={() => onChange(option.value)}
          surface="bg-white"
        />
      ))}
    </ScrollView>
  );
};

/** Two or three views of the same screen. */
export const Segmented = <Value extends string>({
  options,
  value,
  onChange,
  accessibilityLabel,
}: ChipsProps<Value>) => {
  const tailwind = useTailwind();
  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={accessibilityLabel}
      style={tailwind.style('mx-4 flex-row rounded-[10px] bg-gray-200 p-0.5')}>
      {options.map(option => {
        const isSelected = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: isSelected }}
            hitSlop={{ top: 4, bottom: 4 }}
            style={tailwind.style(
              'h-9 flex-1 items-center justify-center rounded-[8px]',
              isSelected ? (tailwind.isDark ? 'bg-gray-500' : 'bg-white') : '',
            )}>
            <Text
              style={tailwind.style(
                'text-md leading-[20px] font-inter-medium-24',
                isSelected ? 'text-gray-950' : 'text-gray-900',
              )}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
};

const COLLAPSED_OPTIONS = 8;

/** Titled choice inside a filter sheet. Long lists start short. */
export const OptionGroup = <Value extends string>({
  title,
  options,
  value,
  onChange,
}: ChipsProps<Value> & { title: string }) => {
  const tailwind = useTailwind();
  const [isExpanded, setIsExpanded] = useState(false);
  const isLong = options.length > COLLAPSED_OPTIONS + 1;
  const visible =
    isLong && !isExpanded
      ? options.filter((option, index) => index < COLLAPSED_OPTIONS || option.value === value)
      : options;

  return (
    <View style={tailwind.style('gap-2.5 pb-6')}>
      <Text style={tailwind.style('text-sm leading-[18px] font-inter-medium-24 text-gray-900')}>
        {title}
      </Text>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={title}
        style={tailwind.style('flex-row flex-wrap gap-2')}>
        {visible.map(option => (
          <Chip
            key={option.value}
            label={option.label}
            isSelected={option.value === value}
            onPress={() => onChange(option.value)}
            surface="bg-white"
          />
        ))}
      </View>
      {isLong && !isExpanded ? (
        <Pressable
          onPress={() => setIsExpanded(true)}
          accessibilityRole="button"
          style={tailwind.style('min-h-[44px] justify-center self-start')}>
          <Text style={tailwind.style('text-md font-inter-medium-24 text-blue-900')}>
            {i18n.t('BACKOFFICE.SHOW_ALL', { count: options.length })}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
};

const DayField = ({
  label,
  day,
  onChange,
}: {
  label: string;
  day: string;
  onChange: (day: string) => void;
}) => {
  const tailwind = useTailwind();
  const date = day ? fromDay(day) : new Date();
  const row =
    'min-h-[48px] flex-1 flex-row items-center justify-between rounded-[10px] bg-gray-100 pl-3.5 pr-2';
  const name = (
    <Text style={tailwind.style('text-md font-inter-420-20 text-gray-900')}>{label}</Text>
  );

  if (Platform.OS === 'ios') {
    return (
      <View style={tailwind.style(row)}>
        {name}
        <DateTimePicker
          value={date}
          mode="date"
          display="compact"
          locale={i18n.locale.replace('_', '-')}
          maximumDate={new Date()}
          themeVariant={tailwind.isDark ? 'dark' : 'light'}
          accentColor={tailwind.color('text-blue-800')}
          accessibilityLabel={label}
          onChange={(_, picked) => picked && onChange(toDay(picked))}
        />
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${formatDay(day)}`}
      onPress={() =>
        DateTimePickerAndroid.open({
          value: date,
          mode: 'date',
          maximumDate: new Date(),
          onChange: (event, picked) => {
            if (event.type === 'set' && picked) onChange(toDay(picked));
          },
        })
      }
      style={tailwind.style(row, 'pr-3.5')}>
      {name}
      <Text style={tailwind.style('text-md font-inter-medium-24 text-gray-950')}>
        {formatDay(day)}
      </Text>
    </Pressable>
  );
};

interface PeriodFieldProps {
  value: Period;
  onChange: (period: Period) => void;
  maxDays?: number;
  /** Adds "any date", for lists that are not tied to a period. */
  isOptional?: boolean;
}

/** Days only come from the calendar: a half-typed date once flooded the API. */
export const PeriodField = ({ value, onChange, maxDays, isOptional }: PeriodFieldProps) => {
  const tailwind = useTailwind();
  const hasPeriod = Boolean(value.from && value.to);
  const selected = hasPeriod ? String(matchPreset(value) ?? 'custom') : 'any';
  const options: Option[] = [
    ...(isOptional ? [{ value: 'any', label: i18n.t('BACKOFFICE.ANY_DATE') }] : []),
    ...PRESET_DAYS.map(days => ({
      value: String(days),
      label: i18n.t('BACKOFFICE.LAST_DAYS', { count: days }),
    })),
  ];

  return (
    <View>
      <View style={tailwind.style('-mb-3.5')}>
        <OptionGroup
          title={i18n.t('BACKOFFICE.PERIOD')}
          options={options}
          value={selected}
          onChange={preset => onChange(preset === 'any' ? NO_PERIOD : presetPeriod(Number(preset)))}
        />
      </View>
      {hasPeriod ? (
        <View style={tailwind.style('flex-row gap-2 pb-6')}>
          <DayField
            label={i18n.t('BACKOFFICE.FROM')}
            day={value.from}
            onChange={day => onChange(changePeriod(value, 'from', day, maxDays))}
          />
          <DayField
            label={i18n.t('BACKOFFICE.TO')}
            day={value.to}
            onChange={day => onChange(changePeriod(value, 'to', day, maxDays))}
          />
        </View>
      ) : (
        <View style={tailwind.style('pb-3.5')} />
      )}
    </View>
  );
};
