export type RiskLevel = 'alto' | 'medio' | 'radar';
export type RetentionStatus = 'aberto' | 'em_contato' | 'tratado' | 'ignorado';

export interface RiskSignal {
  sinal: string;
  detalhe: string;
  pontos: number;
}

/** Everything but the key, the score and the status may be missing. */
export interface RetentionItem {
  cliente_key: string;
  score: number;
  nivel?: RiskLevel;
  narrativa?: string;
  fatores?: RiskSignal[];
  cliente_nome?: string;
  contact_id?: number;
  plano_valor?: number;
  status_retencao: RetentionStatus;
  tratado_por?: string;
  tratado_em?: string;
  comentario?: string;
  /** JSON list of `{ at, by, to }`, one per save. */
  edit_history?: string;
}

export interface RetentionStats {
  total: number;
  alto: number;
  medio: number;
  radar: number;
  receita_em_risco: number;
}

export interface RetentionQueueResponse {
  queue: RetentionItem[];
  stats: RetentionStats;
  total_filtrado: number;
}
