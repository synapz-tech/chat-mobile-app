export const DASH = '—';

type Maybe<T> = T | null | undefined;

const isNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

const plainSpaces = (text: string) => text.replace(/[\u00A0\u202F]/g, ' ');

/** `R$ 1.234,56`. A missing value is a dash, never zero. */
export function formatMoney(value: Maybe<number>, currency = 'BRL'): string {
  if (!isNumber(value)) return DASH;
  return plainSpaces(
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: currency || 'BRL' }).format(
      value,
    ),
  );
}

export function formatNumber(value: Maybe<number>, digits = 0): string {
  if (!isNumber(value)) return DASH;
  return new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

const pad = (value: number) => String(value).padStart(2, '0');

/** `29/12 · 14:02`, with the year when it is not the current one. */
export function formatDateTime(iso: Maybe<string>, now = new Date()): string {
  if (!iso) return DASH;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return DASH;
  const day = `${pad(date.getDate())}/${pad(date.getMonth() + 1)}`;
  const year = date.getFullYear() === now.getFullYear() ? '' : `/${date.getFullYear()}`;
  return `${day}${year} · ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** `2026-12-29` → `29/12`. Text only: a `Date` would shift the day by time zone. */
export function formatDay(day: Maybe<string>): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(day ?? '');
  return match ? `${match[3]}/${match[2]}` : DASH;
}

/** `45 s`, `12 min`, `2 h 05`, `3 d 4 h`. */
export function formatDuration(seconds: Maybe<number>): string {
  if (!isNumber(seconds) || seconds < 0) return DASH;
  if (Math.round(seconds) < 60) return `${Math.round(seconds)} s`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ${pad(minutes % 60)}`;
  const days = `${Math.floor(hours / 24)} d`;
  return hours % 24 ? `${days} ${hours % 24} h` : days;
}

export function sentenceCase(text: string): string {
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : text;
}
