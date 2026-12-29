import { formatDay } from './format';

/** Inclusive days as `YYYY-MM-DD`; both empty = no period. */
export interface Period {
  from: string;
  to: string;
}

export const NO_PERIOD: Period = { from: '', to: '' };
export const PRESET_DAYS = [7, 30, 90] as const;

const DAY_MS = 86_400_000;
const pad = (value: number) => String(value).padStart(2, '0');

export function toDay(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Local noon, so a time zone or a clock change never moves the day. */
export function fromDay(day: string): Date {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year, month - 1, date, 12);
}

export function addDays(day: string, amount: number): string {
  const date = fromDay(day);
  date.setDate(date.getDate() + amount);
  return toDay(date);
}

export function presetPeriod(days: number, today = toDay(new Date())): Period {
  return { from: addDays(today, 1 - days), to: today };
}

export function periodDays({ from, to }: Period): number {
  if (!from || !to) return 0;
  return Math.round((fromDay(to).getTime() - fromDay(from).getTime()) / DAY_MS) + 1;
}

/** The preset the period matches, or `null` for a custom one. */
export function matchPreset(period: Period, today = toDay(new Date())): number | null {
  if (period.to !== today) return null;
  return PRESET_DAYS.find(days => days === periodDays(period)) ?? null;
}

/** Applies a picked day, keeping the order and the maximum length. */
export function changePeriod(
  period: Period,
  edge: 'from' | 'to',
  day: string,
  maxDays?: number,
): Period {
  const next = { from: period.from || day, to: period.to || day, [edge]: day };
  if (next.from > next.to) return { from: day, to: day };
  if (maxDays && periodDays(next) > maxDays) {
    return edge === 'from'
      ? { from: day, to: addDays(day, maxDays - 1) }
      : { from: addDays(day, 1 - maxDays), to: day };
  }
  return next;
}

export function periodLabel({ from, to }: Period): string {
  return from === to ? formatDay(from) : `${formatDay(from)} – ${formatDay(to)}`;
}
