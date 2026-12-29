import {
  belongsTo,
  countFilters,
  defaultFilters,
  fetchReviews,
  fetchStats,
  INITIAL_VIEW,
  needsFollowUp,
  saveNote,
  type CsatReview,
} from '../csat';

const review = (change: Partial<CsatReview>): CsatReview => ({
  id: 1,
  created_at: '2026-12-10T12:00:00Z',
  rating: 2,
  category: 'detrator',
  status: 'pendente',
  ...change,
});

const bodies = () =>
  (global.fetch as jest.Mock).mock.calls.map(([, request]) => JSON.parse(request.body));

describe('CSAT', () => {
  beforeEach(() => {
    global.fetch = jest.fn(async () => ({
      ok: true,
      status: 200,
      text: async () => '{"success":true,"items":[],"total":0,"stats":{},"item":{}}',
    })) as unknown as typeof fetch;
  });

  it('keeps in the list only the reviews of the chosen status and category', () => {
    expect(belongsTo(review({}), INITIAL_VIEW)).toBe(true);
    expect(belongsTo(review({ status: 'resolvido' }), INITIAL_VIEW)).toBe(false);
    expect(belongsTo(review({ category: 'neutro' }), INITIAL_VIEW)).toBe(false);
    expect(belongsTo(review({ category: null }), { status: '', category: '' })).toBe(true);
  });

  it('asks no follow-up for promoters, but does for unrated reviews', () => {
    expect(needsFollowUp(review({ category: 'promotor' }))).toBe(false);
    expect(needsFollowUp(review({ category: null, rating: null }))).toBe(true);
  });

  it('always sends the period, and the numbers never follow the view', async () => {
    const filters = {
      technician: 'Técnico 1',
      period: { from: '2026-12-01', to: '2026-12-10' },
    };
    await fetchReviews('tok', 9, filters, INITIAL_VIEW, 2);
    await fetchStats('tok', 9, filters);
    const scope = {
      account_id: 9,
      from: '2026-12-01',
      to: '2026-12-10',
      technician_name: 'Técnico 1',
    };
    expect(bodies()).toEqual([
      {
        action: 'list',
        ...scope,
        category: 'detrator',
        status: 'pendente',
        page: 2,
        page_size: 25,
      },
      { action: 'stats', ...scope },
    ]);
  });

  it('reads the empty answer of a period without reviews as zero, not as a failure', async () => {
    const answer = (status: number, body: string) =>
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: status < 400,
        status,
        text: async () => body,
      });
    const filters = defaultFilters();
    answer(200, '');
    expect(await fetchReviews('tok', 9, filters, INITIAL_VIEW, 1)).toEqual({ items: [], total: 0 });
    answer(200, '');
    expect(await fetchStats('tok', 9, filters)).toMatchObject({ total: 0, media: 0 });
    answer(500, '');
    await expect(fetchStats('tok', 9, filters)).rejects.toMatchObject({ status: 500 });
    answer(200, '<html>');
    await expect(fetchReviews('tok', 9, filters, INITIAL_VIEW, 1)).rejects.toMatchObject({
      code: 'invalid_response',
    });
  });

  it('sends an empty note, which erases the stored one', async () => {
    await saveNote('tok', 9, 5, '   ');
    expect(bodies()).toEqual([{ action: 'update_comment', account_id: 9, id: 5, comentario: '' }]);
  });

  it('counts only what differs from the initial filters', () => {
    expect(countFilters(defaultFilters())).toBe(0);
    expect(
      countFilters({ technician: 'A', period: { from: '2026-01-01', to: '2026-01-02' } }),
    ).toBe(2);
  });
});
