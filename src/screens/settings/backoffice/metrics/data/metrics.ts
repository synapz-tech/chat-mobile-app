import { postWebhook } from '../../shared/data/client';
import type { Period } from '../../shared/data/period';

/** Seconds of business time, as the API computes them. */
export interface Timing {
  mediana_seg: number | null;
  quantidade: number;
}

export interface MetricsSummary {
  cards: { fila: Timing; primeira_resposta: Timing; resposta: Timing; encerramento?: Timing };
  contadores: {
    sem_atendimento: number;
    sem_resposta: number;
    aguardando_agora: number;
    fora_do_horario: number;
    em_atendimento?: number;
  };
  caixas_sem_horario?: { inbox_id: number; nome: string }[];
}

export interface AgentMetrics {
  user_id: number | null;
  user_nome: string;
  fila: Timing;
  primeira_resposta: Timing;
  resposta: Timing;
  encerramento?: Timing;
}

export const TIMINGS = ['fila', 'primeira_resposta', 'resposta', 'encerramento'] as const;

/** Below this many conversations the median swings too much to compare. */
export const SMALL_SAMPLE = 30;

/** Who took most conversations first; ties by name. */
export function byVolume(agents: AgentMetrics[]): AgentMetrics[] {
  return [...agents].sort(
    (a, b) =>
      b.fila.quantidade - a.fila.quantidade || a.user_nome.localeCompare(b.user_nome, 'pt-BR'),
  );
}

const ROUTE = 'atendimento-metricas';

export const fetchSummary = (
  token: string,
  accountId: number,
  { from, to }: Period,
): Promise<MetricsSummary> =>
  postWebhook(ROUTE, token, { action: 'resumo', account_id: accountId, from, to });

export async function fetchAgents(
  token: string,
  accountId: number,
  { from, to }: Period,
): Promise<AgentMetrics[]> {
  const { itens } = await postWebhook<{ itens: AgentMetrics[] }>(ROUTE, token, {
    action: 'por_atendente',
    account_id: accountId,
    from,
    to,
  });
  return byVolume(itens ?? []);
}
