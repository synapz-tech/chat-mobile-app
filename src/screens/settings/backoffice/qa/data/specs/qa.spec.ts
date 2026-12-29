import {
  belongsTo,
  defaultFilters,
  fetchReviews,
  fetchStats,
  knownVerdict,
  mergeAgents,
  scoreTone,
  targetOf,
  type QaStats,
} from '../qa';

const stats = (change: Partial<QaStats>): QaStats => ({
  total: 1,
  nota_media: 8,
  com_violacoes: 0,
  by_veredito: {},
  by_agente: [],
  pendentes: 0,
  ...change,
});

describe('QA', () => {
  it.each([
    [8.5, 'success'],
    [8.4, 'warning'],
    [7, 'warning'],
    [6.9, 'danger'],
    [undefined, 'neutral'],
    [NaN, 'neutral'],
  ])('a score of %s with target 8.5 is %s', (score, tone) => {
    expect(scoreTone(score, 8.5)).toBe(tone);
  });

  it('uses the target of the account, or the default one', () => {
    expect(targetOf(stats({ meta_nota: 9 }))).toBe(9);
    expect(targetOf(stats({}))).toBe(8.5);
    expect(targetOf(null)).toBe(8.5);
  });

  it('treats a review without status as pending', () => {
    expect(belongsTo({ conversation_id: 1 }, 'pendente')).toBe(true);
    expect(belongsTo({ conversation_id: 1, review_status: 'revisada' }, 'pendente')).toBe(false);
    expect(belongsTo({ conversation_id: 1, review_status: 'revisada' }, '')).toBe(true);
  });

  it('ignores a verdict it does not know', () => {
    expect(knownVerdict('parcial')).toBe('parcial');
    expect(knownVerdict('novo_veredito')).toBeNull();
    expect(knownVerdict(undefined)).toBeNull();
  });

  it('keeps the agents already known when the numbers are filtered', () => {
    const known = mergeAgents(
      [],
      stats({
        by_agente: [
          { agente_id: 2, agente_nome: 'Bia' },
          { agente_id: 1, agente_nome: 'Ana' },
          { agente_id: null, agente_nome: null },
        ],
      }),
    );
    expect(known.map(agent => agent.label)).toEqual(['Ana', 'Bia']);
    expect(
      mergeAgents(known, stats({ by_agente: [{ agente_id: 1, agente_nome: 'Ana' }] })),
    ).toEqual(known);
  });

  it('always sends the sector and the period, and the numbers never follow the review status', async () => {
    global.fetch = jest.fn(async () => ({
      ok: true,
      status: 200,
      text: async () => '{"success":true,"items":[],"total":0,"stats":{}}',
    })) as unknown as typeof fetch;
    const filters = { ...defaultFilters(), agentId: '12' };
    await fetchReviews('tok', 9, 'comercial', filters, 'pendente', 1);
    await fetchStats('tok', 9, 'comercial', filters);
    const [list, numbers] = (global.fetch as jest.Mock).mock.calls.map(([, request]) =>
      JSON.parse(request.body),
    );
    expect(list).toMatchObject({
      setor: 'comercial',
      agente_id: 12,
      review_status: 'pendente',
      ...filters.period,
    });
    expect(numbers).toMatchObject({ setor: 'comercial', agente_id: 12, ...filters.period });
    expect(numbers).not.toHaveProperty('review_status');
  });
});
