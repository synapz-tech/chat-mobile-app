import { cleanComment, COMMENT_MAX } from '../free-text';
import {
  formatDateTime,
  formatDay,
  formatDuration,
  formatMoney,
  formatNumber,
  sentenceCase,
} from '../format';
import {
  changePeriod,
  matchPreset,
  periodDays,
  periodLabel,
  presetPeriod,
  type Period,
} from '../period';
import { initialPagedState, mergeByKey, nextPage, pagedReducer } from '../paged-list';

describe('cleanComment', () => {
  it('removes hidden characters and HTML comments, keeps line breaks', () => {
    expect(cleanComment('  Ligar\u200B amanhã<!-- x -->\nàs 10h ')).toBe('Ligar amanhã\nàs 10h');
  });
  it('shortens long repetitions and caps the size', () => {
    expect(cleanComment('kkkkkkkkkkkk')).toBe('kkkkkk');
    expect(cleanComment('ab'.repeat(2000))).toHaveLength(COMMENT_MAX);
  });
});

describe('format', () => {
  it('never turns a missing value into zero', () => {
    for (const empty of [null, undefined, NaN]) {
      expect(formatMoney(empty)).toBe('—');
      expect(formatNumber(empty)).toBe('—');
      expect(formatDuration(empty)).toBe('—');
    }
    expect(formatMoney(0)).toBe('R$ 0,00');
    expect(formatDateTime(null)).toBe('—');
    expect(formatDateTime('x')).toBe('—');
    expect(formatDay('')).toBe('—');
  });
  it('formats in the Brazilian style', () => {
    expect(formatMoney(1234.5)).toBe('R$ 1.234,50');
    expect(formatNumber(8.456, 1)).toBe('8,5');
    expect(formatDay('2026-12-09')).toBe('09/12');
    const at = new Date(2026, 11, 9, 7, 5);
    expect(formatDateTime(at.toISOString(), at)).toBe('09/12 · 07:05');
    expect(formatDateTime(at.toISOString(), new Date(2027, 0, 2))).toBe('09/12/2026 · 07:05');
    expect(sentenceCase('fatura vencida')).toBe('Fatura vencida');
  });
  it.each([
    [0, '0 s'],
    [45, '45 s'],
    [59.9, '1 min'],
    [720, '12 min'],
    [3599, '1 h 00'],
    [7500, '2 h 05'],
    [273_600, '3 d 4 h'],
    [345_600, '4 d'],
  ])('duration of %d seconds is %s', (seconds, label) => {
    expect(formatDuration(seconds)).toBe(label);
  });
});

describe('period', () => {
  const today = '2026-12-29';
  it('counts today in the preset', () => {
    expect(presetPeriod(30, today)).toEqual({ from: '2026-11-30', to: today });
    expect(periodDays(presetPeriod(30, today))).toBe(30);
    expect(matchPreset(presetPeriod(7, today), today)).toBe(7);
    expect(matchPreset({ from: '2026-12-01', to: '2026-12-05' }, today)).toBeNull();
  });
  it('keeps the order and the maximum length', () => {
    const period: Period = { from: '2026-12-10', to: '2026-12-20' };
    expect(changePeriod(period, 'from', '2026-12-25')).toEqual({
      from: '2026-12-25',
      to: '2026-12-25',
    });
    expect(changePeriod(period, 'from', '2025-01-01', 180)).toEqual({
      from: '2025-01-01',
      to: '2025-06-29',
    });
    expect(periodDays(changePeriod(period, 'from', '2025-01-01', 180))).toBe(180);
    expect(changePeriod({ from: '', to: '' }, 'to', today)).toEqual({ from: today, to: today });
  });
  it('labels a single day once', () => {
    expect(periodLabel({ from: today, to: today })).toBe('29/12');
    expect(periodLabel({ from: '2026-12-01', to: today })).toBe('01/12 – 29/12');
  });
});

describe('paged list', () => {
  const keyOf = (item: { id: number }) => String(item.id);

  it('asks again for the page that lost items', () => {
    expect(nextPage(20, 20)).toBe(2);
    expect(nextPage(17, 20)).toBe(1);
    expect(nextPage(37, 20)).toBe(2);
    expect(nextPage(39, 20, 2)).toBe(3);
  });
  it('merges without repeating and keeps the array when nothing is new', () => {
    const current = [{ id: 1 }, { id: 2 }];
    expect(mergeByKey(current, [{ id: 2 }, { id: 3 }, { id: 3 }], keyOf)).toEqual([
      { id: 1 },
      { id: 2 },
      { id: 3 },
    ]);
    expect(mergeByKey(current, [{ id: 1 }], keyOf)).toBe(current);
  });
  it('drops everything when another query starts', () => {
    const loaded = pagedReducer(initialPagedState<{ id: number }, null>('a'), {
      type: 'loaded',
      result: { items: [{ id: 1 }], total: 1, meta: null },
    });
    expect(loaded).toMatchObject({ status: 'ready', isAtEnd: true });
    expect(pagedReducer(loaded, { type: 'started', queryKey: 'b' })).toEqual(
      initialPagedState('b'),
    );
  });
});
