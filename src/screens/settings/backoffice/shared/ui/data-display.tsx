import React from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { useTailwind } from '@/theme/useTailwind';

import { formatDay, formatNumber } from '../data/format';

export type Tone = 'danger' | 'warning' | 'success' | 'info' | 'neutral';

// Light background with dark text of the same scale: readable in both themes.
const BADGE: Record<Tone, [string, string]> = {
  danger: ['bg-ruby-100', 'text-ruby-900'],
  warning: ['bg-amber-100', 'text-amber-900'],
  success: ['bg-green-100', 'text-green-900'],
  info: ['bg-blue-100', 'text-blue-900'],
  neutral: ['bg-gray-100', 'text-gray-900'],
};

export const toneText = (tone: Tone) => BADGE[tone][1];

export const Badge = ({ label, tone = 'neutral' }: { label: string; tone?: Tone }) => {
  const tailwind = useTailwind();
  const [background, text] = BADGE[tone];
  return (
    <View style={tailwind.style('self-start rounded-md px-2 py-[3px]', background)}>
      <Text style={tailwind.style('text-cxs leading-[18px] font-inter-medium-24', text)}>
        {label}
      </Text>
    </View>
  );
};

export interface Stat {
  key: string;
  label: string;
  value: string;
  hint?: string;
  tone?: Tone;
}

/** Numbers in two columns: value first, then what it is. */
export const StatGrid = ({ stats }: { stats: Stat[] }) => {
  const tailwind = useTailwind();
  return (
    <View style={tailwind.style('mx-4 flex-row flex-wrap justify-between gap-y-2')}>
      {stats.map(({ key, label, value, hint, tone }) => (
        <View
          key={key}
          accessible
          accessibilityLabel={[label, value, hint].filter(Boolean).join(', ')}
          style={tailwind.style('w-[49%] rounded-[13px] bg-white px-4 py-3')}>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.7}
            style={tailwind.style(
              'text-[22px] leading-[28px] font-inter-580-24',
              tone ? toneText(tone) : 'text-gray-950',
            )}>
            {value}
          </Text>
          <Text style={tailwind.style('text-cxs leading-[18px] font-inter-420-20 text-gray-900')}>
            {label}
          </Text>
          {hint ? (
            <Text style={tailwind.style('text-xs leading-[16px] font-inter-420-20 text-gray-900')}>
              {hint}
            </Text>
          ) : null}
        </View>
      ))}
    </View>
  );
};

interface CardActionProps {
  label: string;
  onPress: () => void;
  isPrimary?: boolean;
  isBusy?: boolean;
  isDisabled?: boolean;
}

export const CardAction = ({ label, onPress, isPrimary, isBusy, isDisabled }: CardActionProps) => {
  const tailwind = useTailwind();
  const text = isPrimary ? 'text-white' : 'text-gray-950';
  return (
    <Pressable
      onPress={onPress}
      disabled={isBusy || isDisabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ busy: !!isBusy, disabled: !!(isBusy || isDisabled) }}
      style={({ pressed }) =>
        tailwind.style(
          'h-11 flex-1 items-center justify-center rounded-[10px] px-3',
          isPrimary ? 'bg-blue-800' : 'bg-gray-100',
          pressed || isDisabled ? 'opacity-60' : '',
        )
      }>
      {isBusy ? (
        <ActivityIndicator color={tailwind.color(text)} />
      ) : (
        <Text numberOfLines={1} style={tailwind.style('text-md font-inter-medium-24', text)}>
          {label}
        </Text>
      )}
    </Pressable>
  );
};

export interface DetailRow {
  label: string;
  value: string;
}

export const DetailRows = ({ rows }: { rows: DetailRow[] }) => {
  const tailwind = useTailwind();
  return (
    <View>
      {rows.map(({ label, value }, index) => (
        <View
          key={label}
          style={tailwind.style(
            'flex-row justify-between gap-4 py-2.5',
            index > 0 ? 'border-t border-t-gray-200' : '',
          )}>
          <Text style={tailwind.style('text-md leading-[20px] font-inter-420-20 text-gray-900')}>
            {label}
          </Text>
          <Text
            style={tailwind.style(
              'flex-1 text-right text-md leading-[20px] font-inter-medium-24 text-gray-950',
            )}>
            {value}
          </Text>
        </View>
      ))}
    </View>
  );
};

/** Labelled bar: `value` out of `max`, with the number always written. */
export const MeterRow = ({
  label,
  valueLabel,
  value,
  max,
}: {
  label: string;
  valueLabel: string;
  value: number;
  max: number;
}) => {
  const tailwind = useTailwind();
  const share = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return (
    <View accessible accessibilityLabel={`${label}, ${valueLabel}`} style={tailwind.style('py-2')}>
      <View style={tailwind.style('flex-row justify-between gap-4')}>
        <Text
          style={tailwind.style('flex-1 text-md leading-[20px] font-inter-420-20 text-gray-950')}>
          {label}
        </Text>
        <Text style={tailwind.style('text-md leading-[20px] font-inter-medium-24 text-gray-950')}>
          {valueLabel}
        </Text>
      </View>
      <View style={tailwind.style('mt-1.5 h-1.5 overflow-hidden rounded-full bg-gray-200')}>
        <View style={[tailwind.style('h-full rounded-full bg-blue-800'), { width: `${share}%` }]} />
      </View>
    </View>
  );
};

export interface Segment {
  key: string;
  label: string;
  value: number;
  tone: Exclude<Tone, 'info'>;
}

const SEGMENT_COLOR: Record<Segment['tone'], string> = {
  danger: 'bg-ruby-700',
  warning: 'bg-amber-700',
  success: 'bg-green-700',
  neutral: 'bg-gray-600',
};

/** How a total splits: one bar, and a legend with every number written. */
export const SplitBar = ({ segments }: { segments: Segment[] }) => {
  const tailwind = useTailwind();
  const visible = segments.filter(segment => segment.value > 0);
  return (
    <View>
      <View style={tailwind.style('h-2 flex-row gap-0.5 overflow-hidden rounded-full bg-gray-200')}>
        {visible.map(({ key, value, tone }) => (
          <View key={key} style={[tailwind.style(SEGMENT_COLOR[tone]), { flex: value }]} />
        ))}
      </View>
      <View style={tailwind.style('mt-3 flex-row gap-3')}>
        {segments.map(({ key, label, value, tone }) => (
          <View
            key={key}
            accessible
            accessibilityLabel={`${label}, ${formatNumber(value)}`}
            style={tailwind.style('flex-1')}>
            <Text style={tailwind.style('text-lg leading-[24px] font-inter-580-24 text-gray-950')}>
              {formatNumber(value)}
            </Text>
            <View style={tailwind.style('flex-row items-center gap-1.5')}>
              <View style={tailwind.style('h-2 w-2 rounded-full', SEGMENT_COLOR[tone])} />
              <Text
                numberOfLines={1}
                style={tailwind.style(
                  'flex-1 text-cxs leading-[18px] font-inter-420-20 text-gray-900',
                )}>
                {label}
              </Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
};

export interface DayValue {
  date: string;
  value: number;
}

const CHART_HEIGHT = 96;

export const DayBars = ({ days, label }: { days: DayValue[]; label: string }) => {
  const tailwind = useTailwind();
  if (days.length === 0) return null;
  const peak = days.reduce((best, day) => (day.value > best.value ? day : best), days[0]);
  const caption = `${label}: ${formatNumber(peak.value)} (${formatDay(peak.date)})`;
  const axis = 'text-xs leading-[16px] font-inter-420-20 text-gray-900';

  return (
    <View accessible accessibilityLabel={caption}>
      <Text style={tailwind.style('mb-3 text-cxs leading-[18px] font-inter-420-20 text-gray-900')}>
        {caption}
      </Text>
      <View
        style={[
          tailwind.style('flex-row items-end border-b border-b-gray-300'),
          { height: CHART_HEIGHT, gap: days.length > 60 ? 1 : 2 },
        ]}>
        {days.map(({ date, value }) => (
          <View
            key={date}
            style={[
              tailwind.style('flex-1 rounded-t-[2px] bg-blue-800'),
              {
                height:
                  peak.value > 0
                    ? Math.max(value > 0 ? 2 : 0, (value / peak.value) * CHART_HEIGHT)
                    : 0,
              },
            ]}
          />
        ))}
      </View>
      <View style={tailwind.style('mt-1.5 flex-row justify-between')}>
        <Text style={tailwind.style(axis)}>{formatDay(days[0].date)}</Text>
        <Text style={tailwind.style(axis)}>{formatDay(days[days.length - 1].date)}</Text>
      </View>
    </View>
  );
};
