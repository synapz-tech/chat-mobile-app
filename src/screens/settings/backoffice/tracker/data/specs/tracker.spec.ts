import i18n from '@/i18n';

import { BackofficeError } from '../../../shared/data/client';
import { fetchFunnelLeads, NO_FUNNEL_FILTERS } from '../client';
import {
  conversationNumber,
  funnelLeadView,
  groupLabel,
  reserveLeadView,
  timelineRow,
} from '../lead-view';
import { canUseFunnel, isReserveAnswer } from '../mode';
import { knownSpend, metricsNotices, periodRevenue, sortCampaigns } from '../numbers';
import type { FunnelLead, FunnelMetrics, FunnelRow, ReserveLead, TimelineEvent } from '../types';

const row = (change: Partial<FunnelRow> = {}): FunnelRow => ({
  id: '1',
  name: 'Campanha',
  spend: 100,
  conversations: 10,
  sales: 1,
  revenue: 99.9,
  cost_per_conversation: 10,
  cost_per_qualified: null,
  cost_per_scheduled: null,
  cac: 100,
  roas: 12,
  ...change,
});

const metrics = (change: Partial<FunnelMetrics> = {}): FunnelMetrics => ({
  currency: 'BRL',
  features: {
    qualified: true,
    scheduled: false,
    sale_source: 'ixc',
    value_months: 12,
    business_type: 'isp',
  },
  funnel: null,
  totals: row(),
  rows: [],
  no_spend_row: null,
  by_day: [],
  health: { spend_last_ok_at: '2026-12-28T00:00:00Z', warnings: [] },
  ...change,
});

const lead = (change: Partial<FunnelLead> = {}): FunnelLead => ({
  conversation_display_id: '1008',
  touch_id: 7,
  person: null,
  first_touched_at: '2026-12-10T12:00:00Z',
  campaign_name: null,
  ad_name: null,
  group: 'open',
  loss_reason: null,
  loss_reason_text: null,
  value: null,
  currency: null,
  assignee: null,
  replied: null,
  ...change,
});

beforeAll(() => {
  i18n.locale = 'pt_BR';
});

describe('source of the numbers', () => {
  it('opens the funnel only to the accounts and roles of the web Backoffice', () => {
    expect(canUseFunnel(41, false)).toBe(true);
    expect(canUseFunnel(4, true)).toBe(true);
    expect(canUseFunnel(4, false)).toBe(false);
    expect(canUseFunnel(999, true)).toBe(false);
  });

  it('falls to the reserve only when the API refuses the funnel', () => {
    expect(isReserveAnswer(new BackofficeError(403, 'funnel_not_enabled'))).toBe(true);
    expect(isReserveAnswer(new BackofficeError(403, 'money_forbidden'))).toBe(true);
    expect(isReserveAnswer(new BackofficeError(403, 'forbidden_account'))).toBe(false);
    expect(isReserveAnswer(new BackofficeError(503, 'unavailable'))).toBe(false);
  });
});

describe('money', () => {
  it('does not show as zero an investment nobody read', () => {
    const neverRead = metrics({
      totals: row({ spend: 0 }),
      health: { spend_last_ok_at: null, warnings: [] },
    });
    expect(knownSpend(neverRead)).toBeNull();
    expect(knownSpend(metrics({ totals: row({ spend: 0 }) }))).toBe(0);
    expect(knownSpend(metrics({ currency: null }))).toBeNull();
  });

  it('turns the monthly revenue into the revenue of the period', () => {
    expect(periodRevenue(metrics())).toEqual({ value: 1198.8, currency: 'BRL' });
    expect(periodRevenue(metrics({ totals: row({ revenue: null }) }))).toBeNull();
  });

  it('never adds two currencies', () => {
    const other = (currency: string) => ({ currency, sales: 1, revenue: 10 });
    const totals = (...currencies: string[]) =>
      row({ revenue: null, other_currency: currencies.map(other) });
    const revenue = (change: Partial<FunnelMetrics>) =>
      periodRevenue(metrics({ currency: null, ...change }));
    expect(revenue({ totals: totals('ARS', 'XXX') })).toEqual({ value: 120, currency: 'ARS' });
    expect(revenue({ totals: totals('ARS', 'UYU') })).toBeNull();
    expect(revenue({ totals: totals('XXX') })).toBeNull();
    expect(
      revenue({
        totals: totals('ARS'),
        health: { spend_last_ok_at: null, warnings: ['mixed_currency'] },
      }),
    ).toBeNull();
  });

  it('lists the campaigns by investment, unknown last', () => {
    const rows = [
      row({ id: 'a', spend: null, conversations: 50 }),
      row({ id: 'b', spend: 10 }),
      row({ id: 'c', spend: 0 }),
      row({ id: 'd', spend: 90 }),
    ];
    expect(sortCampaigns(rows).map(item => item.id)).toEqual(['d', 'b', 'c', 'a']);
  });

  it('gives one notice for stale numbers, however many sources are late', () => {
    const warnings = ['spend_stale', 'ixc_stale', 'mixed_currency', 'new_warning'];
    expect(metricsNotices(metrics({ health: { spend_last_ok_at: null, warnings } }))).toEqual([
      'STALE',
      'MIXED_CURRENCY',
    ]);
    expect(metricsNotices(metrics({ health: null }))).toEqual([]);
  });
});

describe('lead card', () => {
  it('names a lead without a name by its conversation', () => {
    expect(funnelLeadView(lead(), false)).toMatchObject({
      key: '7',
      conversationId: 1008,
      title: 'Conversa #1008',
      replied: null,
    });
    expect(funnelLeadView(lead({ conversation_display_id: null }), false).title).toBe(
      'Lead sem nome',
    );
  });

  it('refuses a conversation number that cannot be opened', () => {
    expect([null, undefined, '', 'abc', 0, -1, 1.5].map(conversationNumber)).toEqual(
      Array(7).fill(null),
    );
  });

  it('shows the reason and the value when they exist', () => {
    const lost = lead({ group: 'lost', loss_reason: 'sem_cobertura' });
    expect(funnelLeadView(lost, false)).toMatchObject({
      stage: { label: 'Perdido', tone: 'danger' },
      lossReason: 'Sem cobertura',
      value: null,
    });
    const won = lead({ group: 'won', value: 99.9, currency: 'BRL', value_per_month: true });
    expect(funnelLeadView(won, false).value).toBe('R$ 99,90/mês');
    expect(funnelLeadView({ ...won, currency: 'XXX' }, false).value).toBeNull();
  });

  it('uses the words of a clinic', () => {
    expect([groupLabel('won', false), groupLabel('won', true)]).toEqual(['Vendido', 'Fechou']);
    expect(groupLabel('lost', true)).toBe('Perdido');
  });

  it('reads a reserve lead without card and without conversation', () => {
    const reserve: ReserveLead = {
      sk: 'x',
      received_at: null,
      conversation_id: null,
      content: '  ',
      contact_name: null,
      referral: null,
      kanban: null,
      conversation: null,
    };
    expect(reserveLeadView(reserve)).toMatchObject({
      title: 'Lead sem nome',
      message: null,
      ad: null,
      replied: null,
      stage: { label: 'Fora do funil' },
    });
    expect(
      reserveLeadView({ ...reserve, kanban: { stage_name: 'Proposta', status: 'open' } }).stage
        .label,
    ).toBe('Proposta');
  });
});

describe('timeline', () => {
  const event = (change: Partial<TimelineEvent>): TimelineEvent => ({
    kind: 'click',
    at: '2026-12-10T03:00:00Z',
    source: 'meta',
    by: null,
    actor: null,
    ad_name: null,
    value: null,
    currency: null,
    loss_reason_text: null,
    since_click_ms: null,
    ...change,
  });

  it('gives an IXC contract only its day', () => {
    const contract = event({
      kind: 'won',
      source: 'ixc',
      by: 'system',
      value: 99.9,
      currency: 'BRL',
      value_per_month: true,
      since_click_ms: 172_800_000,
    });
    expect(timelineRow(contract, false)).toEqual({
      title: 'Vendido',
      when: '10/12',
      details: ['R$ 99,90/mês', '2 d depois do clique'],
    });
    expect(timelineRow({ ...contract, since_click_ms: 0 }, false).details).toContain(
      'No mesmo dia do clique',
    );
  });

  it('says who did it, and when it was the AI', () => {
    expect(timelineRow(event({ kind: 'first_reply', actor: 'Ana B.' }), false).details).toEqual([
      'Por Ana B.',
    ]);
    expect(timelineRow(event({ kind: 'qualified', by: 'ai' }), false).details).toEqual([
      'Marcado pela IA',
    ]);
  });
});

it('sends only the filters in use', async () => {
  global.fetch = jest.fn(async () => ({
    ok: true,
    status: 200,
    text: async () => '{"success":true,"items":[],"total":0}',
  })) as unknown as typeof fetch;
  const period = { from: '2026-12-01', to: '2026-12-10' };
  await fetchFunnelLeads('tok', 41, period, 'no_reply', NO_FUNNEL_FILTERS, 1);
  const [, request] = (global.fetch as jest.Mock).mock.calls[0];
  expect(JSON.parse(request.body)).toEqual({
    action: 'touches',
    account_id: 41,
    since: '2026-12-01',
    until: '2026-12-10',
    no_reply: true,
    page: 1,
    page_size: 25,
  });
});
