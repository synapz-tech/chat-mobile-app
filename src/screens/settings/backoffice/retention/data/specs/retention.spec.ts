import { fetchQueue, saveTreatment } from '../client';
import {
  belongsTo,
  countSheetFilters,
  DEFAULT_FILTERS,
  isCommentCleared,
  isTreatmentChanged,
  lastTreatment,
  rankSignals,
} from '../queue';
import type { RetentionItem } from '../types';

const item = (extra: Partial<RetentionItem> = {}): RetentionItem => ({
  cliente_key: 'ixc:1',
  score: 80,
  nivel: 'alto',
  status_retencao: 'aberto',
  ...extra,
});

const sentBody = () => JSON.parse((global.fetch as jest.Mock).mock.calls[0][1].body);

describe('retention client', () => {
  beforeEach(() => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ success: true, item: item() }),
    });
  });

  it('opens on the untreated customers, without a period', async () => {
    await fetchQueue('t', 4, DEFAULT_FILTERS, 1);
    expect(sentBody()).toEqual({
      action: 'queue',
      account_id: 4,
      status_retencao: 'aberto',
      page: 1,
      per_page: 20,
    });
  });

  it('leaves an empty comment out: the API would ignore it', async () => {
    await saveTreatment('t', 4, 'ixc:1', { status: 'tratado', comment: '  ' });
    expect(sentBody()).toEqual({
      action: 'update_status',
      account_id: 4,
      cliente_key: 'ixc:1',
      status: 'tratado',
    });
  });
});

describe('retention rules', () => {
  it('follows the API default: high and medium, radar only when asked', () => {
    expect(belongsTo(item(), DEFAULT_FILTERS)).toBe(true);
    expect(belongsTo(item({ nivel: 'radar' }), DEFAULT_FILTERS)).toBe(false);
    expect(belongsTo(item({ nivel: 'radar' }), { ...DEFAULT_FILTERS, level: 'radar' })).toBe(true);
    expect(belongsTo(item({ status_retencao: 'tratado' }), DEFAULT_FILTERS)).toBe(false);
    expect(
      belongsTo(item({ status_retencao: 'tratado' }), { ...DEFAULT_FILTERS, status: '' }),
    ).toBe(true);
  });

  it('counts only the choices made in the sheet', () => {
    expect(countSheetFilters(DEFAULT_FILTERS)).toBe(0);
    expect(
      countSheetFilters({
        ...DEFAULT_FILTERS,
        level: 'radar',
        period: { from: '2026-12-01', to: '2026-12-02' },
      }),
    ).toBe(2);
  });

  it('knows what a save would change', () => {
    const saved = { status: 'aberto', comment: 'Ligar amanhã' } as const;
    expect(isTreatmentChanged(saved, { ...saved })).toBe(false);
    expect(isTreatmentChanged(saved, { ...saved, comment: '' })).toBe(false);
    expect(isCommentCleared(saved, { ...saved, comment: ' ' })).toBe(true);
    expect(isTreatmentChanged(saved, { ...saved, comment: 'Já liguei' })).toBe(true);
    expect(isTreatmentChanged(saved, { status: 'tratado', comment: '' })).toBe(true);
  });

  it('reads the last treatment from the log, the old fields or nothing', () => {
    const log = JSON.stringify([
      { by: 'Ana', at: '2026-12-01', to: 'em_contato' },
      { by: 'Bia', at: '2026-12-02', to: 'tratado' },
    ]);
    expect(lastTreatment(item({ edit_history: log }))).toEqual({
      by: 'Bia',
      at: '2026-12-02',
      to: 'tratado',
    });
    expect(lastTreatment(item({ edit_history: '{quebrado', tratado_por: 'Caio' }))).toEqual({
      by: 'Caio',
      at: null,
      to: null,
    });
    expect(lastTreatment(item())).toBeNull();
  });

  it('puts the heaviest signal first and accepts none', () => {
    const signals = [
      { sinal: 'a', detalhe: '', pontos: 5 },
      { sinal: 'b', detalhe: '', pontos: 15 },
    ];
    expect(rankSignals(signals).map(signal => signal.sinal)).toEqual(['b', 'a']);
    expect(rankSignals(undefined)).toEqual([]);
  });
});
