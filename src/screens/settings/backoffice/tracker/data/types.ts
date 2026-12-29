export type LeadGroup =
  | 'customer'
  | 'won'
  | 'marked_sold_no_contract'
  | 'lost'
  | 'scheduled'
  | 'qualified'
  | 'open';

/** One conversation that came from an ad, as the funnel API sends it. */
export interface FunnelLead {
  conversation_display_id: number | string | null;
  touch_id: string | number;
  person: string | null;
  first_touched_at: string;
  campaign_name: string | null;
  ad_name: string | null;
  group: LeadGroup;
  loss_reason: string | null;
  loss_reason_text: string | null;
  value: number | null;
  currency: string | null;
  value_per_month?: boolean;
  assignee: { id: number; name: string | null } | null;
  /** `null` = the Chat was not read. */
  replied: boolean | null;
}

export interface FunnelAssignee {
  id: number;
  name: string | null;
  count: number;
}

/** What comes along with a page of leads. */
export interface FunnelLeadsMeta {
  counts: { no_reply: number | null; needs_stage: number | null };
  assignees: FunnelAssignee[];
  /** Names, owner and "no reply" are known. */
  chat_fields: boolean;
  /** Too many leads for the Chat to be read: a shorter period solves it. */
  chat_limit_hit: boolean;
}

export interface FunnelLeadsPage extends FunnelLeadsMeta {
  items: FunnelLead[];
  total: number;
}

export type TimelineKind =
  | 'click'
  | 'first_reply'
  | 'qualified'
  | 'scheduled'
  | 'won'
  | 'lost'
  | 'marked_sold_no_contract';

export interface TimelineEvent {
  kind: TimelineKind;
  at: string;
  source: string | null;
  by: 'ai' | 'human' | 'system' | null;
  actor: string | null;
  ad_name: string | null;
  value: number | null;
  currency: string | null;
  value_per_month?: boolean;
  loss_reason_text: string | null;
  since_click_ms: number | null;
  date_estimated?: boolean;
}

export type StepKey = 'leads' | 'new_leads' | 'qualified' | 'scheduled' | 'sales';

export interface FunnelStep {
  key: StepKey;
  count: number;
  /** 0..1 over the step before. */
  rate_prev: number | null;
}

/** Totals, or one campaign. `null` = there is no base for that number. */
export interface FunnelRow {
  id: string | null;
  name: string | null;
  spend: number | null;
  conversations: number;
  sales: number;
  revenue: number | null;
  other_currency?: { currency: string; sales: number; revenue: number }[];
  cost_per_conversation: number | null;
  cost_per_qualified: number | null;
  cost_per_scheduled: number | null;
  /** Cost per sale. */
  cac: number | null;
  roas: number | null;
}

export interface FunnelMetrics {
  currency: string | null;
  features: {
    qualified: boolean;
    scheduled: boolean;
    sale_source: 'kanban' | 'ixc';
    value_months: number;
    business_type: 'isp' | 'clinic' | 'other';
  };
  funnel: { steps: FunnelStep[] } | null;
  totals: FunnelRow;
  rows: FunnelRow[];
  /** Leads of ads whose spend is not known. */
  no_spend_row: FunnelRow | null;
  by_day: { date: string; conversations: number; sales: number }[];
  health: { spend_last_ok_at: string | null; warnings: string[] } | null;
}

/** One lead of the reserve API, which has no money. */
export interface ReserveLead {
  sk: string;
  received_at: string | null;
  conversation_id: number | null;
  content: string | null;
  contact_name: string | null;
  referral: { headline?: string | null } | null;
  kanban: { stage_name: string | null; status: 'open' | 'won' | 'lost' } | null;
  conversation: {
    assignee_name: string | null;
    replied: boolean;
    first_reply_seconds: number | null;
  } | null;
}

export interface ReserveAdStats {
  source_id: string;
  headline: string;
  total: number;
  respondidos: number;
  won: number;
  lost: number;
}

export interface ReserveStats {
  total: number;
  com_kanban: number;
  respondidos: number;
  sem_resposta: number;
  by_status: { open: number; won: number; lost: number };
  tempo_resposta_medio_s: number | null;
  by_ad: ReserveAdStats[];
  by_day: { date: string; total: number }[];
}
