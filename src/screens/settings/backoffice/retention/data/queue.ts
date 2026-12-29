import type { Period } from '../../shared/data/period';
import type { Tone } from '../../shared/ui/data-display';
import type { RetentionItem, RetentionStatus, RiskLevel, RiskSignal } from './types';

export const STATUSES: RetentionStatus[] = ['aberto', 'em_contato', 'tratado', 'ignorado'];
export const LEVELS: RiskLevel[] = ['alto', 'medio', 'radar'];

export interface RetentionFilters {
  status: RetentionStatus | '';
  /** Empty = high and medium, which is what the API returns by default. */
  level: RiskLevel | '';
  period: Period;
}

export const DEFAULT_FILTERS: RetentionFilters = {
  status: 'aberto',
  level: '',
  period: { from: '', to: '' },
};

/** Status has its own row on screen, so only the sheet's choices count. */
export function countSheetFilters({ level, period }: RetentionFilters): number {
  return (level ? 1 : 0) + (period.from ? 1 : 0);
}

export function belongsTo(item: RetentionItem, { status, level }: RetentionFilters): boolean {
  const isLevelIncluded = level ? item.nivel === level : item.nivel !== 'radar';
  return isLevelIncluded && (!status || item.status_retencao === status);
}

export const LEVEL_TONE: Record<RiskLevel, Tone> = {
  alto: 'danger',
  medio: 'warning',
  radar: 'neutral',
};

export const STATUS_TONE: Record<RetentionStatus, Tone> = {
  aberto: 'neutral',
  em_contato: 'info',
  tratado: 'success',
  ignorado: 'neutral',
};

export interface Treatment {
  status: RetentionStatus;
  comment: string;
}

export const savedTreatment = (item: RetentionItem): Treatment => ({
  status: item.status_retencao,
  comment: item.comentario ?? '',
});

/** The API ignores an empty comment, so clearing one is not a change to save. */
export function isTreatmentChanged(saved: Treatment, draft: Treatment): boolean {
  const comment = draft.comment.trim();
  return draft.status !== saved.status || (comment !== '' && comment !== saved.comment.trim());
}

export function isCommentCleared(saved: Treatment, draft: Treatment): boolean {
  return draft.comment.trim() === '' && saved.comment.trim() !== '';
}

export function rankSignals(signals: RiskSignal[] | undefined): RiskSignal[] {
  return [...(signals ?? [])].sort((a, b) => b.pontos - a.pontos);
}

export interface LastTreatment {
  by: string | null;
  at: string | null;
  to: RetentionStatus | null;
}

const text = (value: unknown) => (typeof value === 'string' && value ? value : null);

function lastEntry(raw: string | undefined): Record<string, unknown> | null {
  if (!raw) return null;
  try {
    const entries: unknown = JSON.parse(raw);
    const last = Array.isArray(entries) ? entries[entries.length - 1] : null;
    return last !== null && typeof last === 'object' ? (last as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** Who handled the customer last; items without a log only have `tratado_*`. */
export function lastTreatment(item: RetentionItem): LastTreatment | null {
  const entry = lastEntry(item.edit_history);
  const by = text(entry?.by) ?? text(item.tratado_por);
  const at = text(entry?.at) ?? text(item.tratado_em);
  if (!by && !at) return null;
  const to = STATUSES.find(status => status === entry?.to) ?? null;
  return { by, at, to };
}
