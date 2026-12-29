import { byVolume, type AgentMetrics } from '../metrics';

const agent = (user_nome: string, quantidade: number): AgentMetrics => {
  const timing = { mediana_seg: 60, quantidade };
  return { user_id: 1, user_nome, fila: timing, primeira_resposta: timing, resposta: timing };
};

it('lists who took most conversations first, then by name', () => {
  const agents = [agent('Caio', 5), agent('Bia', 5), agent('Ana', 1), agent('Davi', 40)];
  expect(byVolume(agents).map(item => item.user_nome)).toEqual(['Davi', 'Bia', 'Caio', 'Ana']);
});
