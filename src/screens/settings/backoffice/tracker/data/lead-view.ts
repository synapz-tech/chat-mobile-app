import i18n from '@/i18n';

import {
  formatDateTime,
  formatDay,
  formatDuration,
  formatMoney,
  sentenceCase,
} from '../../shared/data/format';
import type { Tone } from '../../shared/ui/data-display';
import type { FunnelLead, LeadGroup, ReserveLead, TimelineEvent } from './types';

/** What a card shows, whichever API the lead came from. */
export interface LeadView {
  key: string;
  conversationId: number | null;
  title: string;
  arrivedAt: string | null;
  ad: string | null;
  campaign: string | null;
  /** First message, only in the reserve. */
  message: string | null;
  stage: { label: string; tone: Tone };
  lossReason: string | null;
  value: string | null;
  assignee: string | null;
  /** `null` = not known, which is not the same as "no reply". */
  replied: boolean | null;
}

export const GROUPS: LeadGroup[] = [
  'open',
  'qualified',
  'scheduled',
  'won',
  'lost',
  'customer',
  'marked_sold_no_contract',
];

const GROUP_TONE: Record<LeadGroup, Tone> = {
  open: 'info',
  qualified: 'info',
  scheduled: 'info',
  won: 'success',
  lost: 'danger',
  customer: 'neutral',
  marked_sold_no_contract: 'warning',
};

/** A clinic closes a deal; the other businesses sell. */
export function groupLabel(group: LeadGroup, isClinic: boolean): string {
  const isOwnWord = isClinic && (group === 'won' || group === 'open');
  return i18n.t(`TRACKER.GROUP.${isOwnWord ? `${group}_clinic` : group}`);
}

/** Postgres sends big numbers as text. */
export function conversationNumber(value: number | string | null | undefined): number | null {
  const id = Number(value ?? NaN);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function titleOf(name: string | null, conversationId: number | null): string {
  if (name?.trim()) return name.trim();
  return conversationId === null
    ? i18n.t('TRACKER.ANONYMOUS')
    : i18n.t('TRACKER.CONVERSATION', { id: conversationId });
}

function moneyLabel(value: number | null, currency: string | null, isMonthly?: boolean) {
  if (value === null || value === undefined || !currency || currency === 'XXX') return null;
  const money = formatMoney(value, currency);
  return isMonthly ? i18n.t('TRACKER.PER_MONTH', { value: money }) : money;
}

export function funnelLeadView(lead: FunnelLead, isClinic: boolean): LeadView {
  const conversationId = conversationNumber(lead.conversation_display_id);
  const reason = lead.loss_reason_text || lead.loss_reason?.replace(/[_-]+/g, ' ') || '';
  return {
    key: String(lead.touch_id),
    conversationId,
    title: titleOf(lead.person, conversationId),
    arrivedAt: lead.first_touched_at,
    ad: lead.ad_name,
    campaign: lead.campaign_name,
    message: null,
    stage: {
      label: groupLabel(lead.group, isClinic),
      tone: GROUP_TONE[lead.group] ?? 'neutral',
    },
    lossReason: lead.group === 'lost' && reason ? sentenceCase(reason) : null,
    value: moneyLabel(lead.value, lead.currency, lead.value_per_month),
    assignee: lead.assignee?.name ?? null,
    replied: lead.replied,
  };
}

function reserveStage(kanban: ReserveLead['kanban']): LeadView['stage'] {
  if (!kanban) return { label: i18n.t('TRACKER.SITUATION.sem_kanban'), tone: 'neutral' };
  if (kanban.status === 'won') return { label: i18n.t('TRACKER.SITUATION.won'), tone: 'success' };
  if (kanban.status === 'lost') return { label: i18n.t('TRACKER.SITUATION.lost'), tone: 'danger' };
  return { label: kanban.stage_name || i18n.t('TRACKER.SITUATION.open'), tone: 'info' };
}

export function reserveLeadView(lead: ReserveLead): LeadView {
  const conversationId = conversationNumber(lead.conversation_id);
  return {
    key: lead.sk,
    conversationId,
    title: titleOf(lead.contact_name, conversationId),
    arrivedAt: lead.received_at,
    ad: lead.referral?.headline || null,
    campaign: null,
    message: lead.content?.trim() || null,
    stage: reserveStage(lead.kanban),
    lossReason: null,
    value: null,
    assignee: lead.conversation?.assignee_name ?? null,
    replied: lead.conversation ? lead.conversation.replied : null,
  };
}

export interface TimelineRow {
  title: string;
  when: string;
  details: string[];
}

function elapsedLabel({ source, since_click_ms }: TimelineEvent): string | null {
  if (typeof since_click_ms !== 'number' || since_click_ms < 0) return null;
  // Contracts only have the day, so zero means the same day, not zero seconds.
  if (source === 'ixc' && since_click_ms === 0) return i18n.t('TRACKER.SAME_DAY');
  return i18n.t('TRACKER.AFTER_CLICK', { time: formatDuration(since_click_ms / 1000) });
}

export function timelineRow(event: TimelineEvent, isClinic: boolean): TimelineRow {
  const isWon = event.kind === 'won';
  // An IXC contract only has the day; its time would read as midnight.
  const when = isWon && event.source === 'ixc' ? formatDay(event.at) : formatDateTime(event.at);
  const elapsed = elapsedLabel(event);
  const author = event.actor
    ? i18n.t('TRACKER.BY', { name: event.actor })
    : event.by === 'ai'
      ? i18n.t('TRACKER.BY_AI')
      : null;
  const details = [
    event.ad_name,
    moneyLabel(event.value, event.currency, event.value_per_month),
    event.loss_reason_text,
    author,
    elapsed,
    event.date_estimated ? i18n.t('TRACKER.ESTIMATED_DATE') : null,
  ];
  return {
    title: i18n.t(`TRACKER.EVENT.${isWon && isClinic ? 'won_clinic' : event.kind}`),
    when,
    details: details.filter((detail): detail is string => Boolean(detail)),
  };
}
