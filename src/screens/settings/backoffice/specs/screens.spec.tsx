import React from 'react';
import TestRenderer, { act, type ReactTestInstance } from 'react-test-renderer';
import { TextInput } from 'react-native';

import i18n from '@/i18n';

import CsatScreen from '../csat/CsatScreen';
import MetricsScreen from '../metrics/MetricsScreen';
import QaScreen from '../qa/QaScreen';
import RetentionScreen from '../retention/RetentionScreen';
import TrackerScreen from '../tracker/TrackerScreen';

let mockSession = { token: 'tok', accountId: 9, isAdmin: true, isReady: true };
jest.mock('../shared/use-backoffice-session', () => ({
  useBackofficeSession: () => mockSession,
}));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: { children: React.ReactNode }) => children,
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('@/svg-icons', () => ({ ChevronLeft: () => null, FilterIcon: () => null }));
jest.mock('@/theme/useTailwind', () => ({
  useTailwind: () => ({ style: () => ({}), color: () => '#000000', isDark: false }),
}));
const mockOpenConversation = jest.fn();
jest.mock('../shared/use-open-conversation', () => ({
  useOpenConversation: () => ({
    openingKey: null,
    openConversation: mockOpenConversation,
    openContact: jest.fn(),
  }),
}));
jest.mock('@react-navigation/native', () => ({ useNavigation: () => ({ goBack: jest.fn() }) }));
jest.mock('@/utils', () => ({ useTabBarHeight: () => 80 }));
const mockShowToast = jest.fn();
jest.mock('@/utils/toastUtils', () => ({
  showToast: (toast: { message: string }) => mockShowToast(toast.message),
}));
jest.mock('@/components-next', () => {
  const { Pressable, Text } = jest.requireActual('react-native');
  return {
    Button: ({ text, handlePress, disabled }: Record<string, never>) => (
      <Pressable onPress={handlePress} disabled={disabled} accessibilityLabel={text}>
        <Text>{text}</Text>
      </Pressable>
    ),
    Icon: () => null,
    BottomSheetHeader: ({ headerText }: { headerText: string }) => <Text>{headerText}</Text>,
  };
});
jest.mock('@/components-next/common/sheet/Sheet', () => ({
  Sheet: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('@react-native-community/datetimepicker', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('@shopify/flash-list', () => {
  const { View } = jest.requireActual('react-native');
  const { Fragment } = jest.requireActual('react');
  return {
    FlashList: (props: Record<string, never>) => {
      const { data, renderItem, keyExtractor, ListHeaderComponent, ListEmptyComponent } =
        props as unknown as {
          data: unknown[];
          renderItem: (row: { item: unknown }) => React.ReactNode;
          keyExtractor: (item: unknown) => string;
          ListHeaderComponent: React.ReactNode;
          ListEmptyComponent: React.ReactNode;
        };
      return (
        <View>
          {ListHeaderComponent}
          {data.length === 0
            ? ListEmptyComponent
            : data.map(item => (
                <Fragment key={keyExtractor(item)}>{renderItem({ item })}</Fragment>
              ))}
        </View>
      );
    },
  };
});

type Body = Record<string, unknown> & { action: string };
type Answers = Record<string, (body: Body) => { status?: number; body: object }>;
let requests: Body[];

const serve = (answers: Answers) => {
  requests = [];
  global.fetch = jest.fn(async (_url: string, request: { body: string }) => {
    const body = JSON.parse(request.body) as Body;
    requests.push(body);
    const answer = answers[body.action](body);
    const status = answer.status ?? 200;
    return {
      ok: status < 400,
      status,
      text: async () => JSON.stringify({ success: status < 400, ...answer.body }),
    };
  }) as unknown as typeof fetch;
};

const open = async (Screen: () => React.JSX.Element) => {
  let renderer!: TestRenderer.ReactTestRenderer;
  await act(async () => {
    renderer = TestRenderer.create(<Screen />);
  });
  return renderer.root;
};

const textOf = (root: ReactTestInstance): string => {
  const read = (node: ReactTestInstance | string): string =>
    typeof node === 'string' ? node : node.children.map(read).join(' ');
  return read(root).replace(/\s+/g, ' ');
};

const press = async (root: ReactTestInstance, label: string, position = 0) => {
  const matches = root.findAll(
    node =>
      typeof node.type !== 'string' &&
      typeof node.props.onPress === 'function' &&
      !node.props.disabled &&
      (node.props.accessibilityLabel === label || textOf(node).trim() === label),
    { deep: false },
  );
  expect(matches.length).toBeGreaterThan(position);
  // The press does not wait for the answer: a test may leave it on the way.
  await act(async () => {
    matches[position].props.onPress();
  });
};

const type = (root: ReactTestInstance, text: string) =>
  act(() => root.findByType(TextInput).props.onChangeText(text));

const swipeSheetAway = (root: ReactTestInstance) =>
  act(() => {
    root
      .findAll(node => typeof node.props.onDismiss === 'function')
      .forEach(node => node.props.onDismiss());
  });

const actions = () => requests.map(request => request.action);

beforeAll(() => {
  i18n.locale = 'pt_BR';
});
beforeEach(() => {
  mockSession = { token: 'tok', accountId: 9, isAdmin: true, isReady: true };
  mockOpenConversation.mockClear();
  mockShowToast.mockClear();
});

describe('Retention', () => {
  const item = {
    cliente_key: 'c1',
    cliente_nome: 'Cliente Um',
    contact_id: 5,
    nivel: 'alto',
    score: 80,
    status_retencao: 'aberto',
    plano_nome: 'Plano 500',
    plano_valor: 100,
    sinais: [],
    atualizado_em: '2026-12-10T12:00:00Z',
  };
  const queue = () => ({
    body: {
      queue: [item],
      stats: { alto: 1, medio: 0, radar: 0, receita_em_risco: 100 },
      total_filtrado: 1,
    },
  });

  it('keeps the text and the customer when saving fails', async () => {
    serve({ queue, update_treatment: () => ({ status: 503, body: { error: 'unavailable' } }) });
    const root = await open(RetentionScreen);
    await press(root, 'Tratar');
    await type(root, 'Combinado desconto');
    await press(root, 'Salvar');
    expect(textOf(root)).toContain('Não foi salvo.');
    expect(root.findByType(TextInput).props.value).toBe('Combinado desconto');
    expect(textOf(root)).toContain('Cliente Um');
  });
});

describe('Saving with another item already open', () => {
  const item = (key: string) => ({
    cliente_key: key,
    cliente_nome: `Cliente ${key}`,
    nivel: 'alto',
    score: 80,
    status_retencao: 'aberto',
    sinais: [],
  });

  it('tells about the failure without touching the item that is open now', async () => {
    const body = {
      success: true,
      queue: [item('A'), item('B')],
      stats: { alto: 2, medio: 0, radar: 0, receita_em_risco: 0 },
      total_filtrado: 2,
    };
    let refuse!: () => void;
    global.fetch = jest.fn((_url: string, request: { body: string }) =>
      JSON.parse(request.body).action === 'queue'
        ? Promise.resolve({ ok: true, status: 200, text: async () => JSON.stringify(body) })
        : new Promise(resolve => {
            refuse = () => resolve({ ok: false, status: 503, text: async () => '{}' });
          }),
    ) as unknown as typeof fetch;
    const root = await open(RetentionScreen);
    await press(root, 'Tratar');
    await type(root, 'Texto do A');
    await press(root, 'Salvar');
    swipeSheetAway(root);
    await press(root, 'Tratar', 1);
    await act(async () => refuse());
    expect(mockShowToast).toHaveBeenCalledWith(expect.stringContaining('Não foi salvo.'));
    expect(textOf(root)).not.toContain('Não foi salvo.');
    expect(root.findByType(TextInput).props.value).toBe('');
  });
});

describe('CSAT', () => {
  const review = (id: number) => ({
    id,
    created_at: '2026-12-10T12:00:00Z',
    customer_name: `Cliente ${id}`,
    rating: 1,
    category: 'detrator',
    status: 'pendente',
    comentario: '',
  });
  const answers: Answers = {
    list: () => ({ body: { items: [review(1), review(2)], total: 2 } }),
    stats: () => ({
      body: { stats: { total: 4, media: 3.25, promotores: 1, neutros: 1, detratores: 2 } },
    }),
    update_status: ({ id, status }) => ({
      body: { item: { ...review(id as number), status } },
    }),
  };

  it('takes a resolved review out of the pending ones without loading again', async () => {
    serve(answers);
    const root = await open(CsatScreen);
    expect(actions().sort()).toEqual(['list', 'stats']);
    await press(root, 'Resolver');
    expect(requests[2]).toMatchObject({ action: 'update_status', id: 1, status: 'resolvido' });
    expect(requests).toHaveLength(3);
    expect(textOf(root)).not.toContain('Cliente 1');
    expect(textOf(root)).toContain('Cliente 2');
  });

  it('keeps the review when the change is refused', async () => {
    serve({ ...answers, update_status: () => ({ status: 500, body: {} }) });
    const root = await open(CsatScreen);
    await press(root, 'Resolver');
    expect(textOf(root)).toContain('Cliente 1');
  });

  it('says what to do when the module is off', async () => {
    const off = () => ({ status: 403, body: { error: 'module_disabled' } });
    serve({ list: off, stats: off });
    const root = await open(CsatScreen);
    expect(textOf(root)).toContain('Este recurso não está ligado nesta conta');
  });
});

describe('QA', () => {
  const review = { conversation_id: 71, agente_nome: 'Ana', nota: 6, veredito: 'parcial' };
  const stats = {
    total: 1,
    nota_media: 6,
    com_violacoes: 0,
    by_veredito: { parcial: 1 },
    by_agente: [{ agente_id: 3, agente_nome: 'Ana' }],
    pendentes: 1,
  };
  const answers: Answers = {
    list: () => ({ body: { items: [review], total: 1 } }),
    stats: () => ({ body: { stats } }),
    update_comment: ({ comentario }) => ({
      body: { item: { ...review, review_comment: comentario } },
    }),
  };

  it('asks nothing for someone who is not an administrator', async () => {
    mockSession = { ...mockSession, isAdmin: false };
    serve(answers);
    await open(QaScreen);
    expect(requests).toEqual([]);
  });

  it('shows the criterion and the topics of the sales team', async () => {
    const sale = {
      ...review,
      subnota_qualificacao_comercial: 4.5,
      tags: ['oferta_incorreta', 'tema_novo'],
    };
    serve({ ...answers, list: () => ({ body: { items: [sale], total: 1 } }) });
    const root = await open(QaScreen);
    await press(root, 'Comercial');
    await press(root, 'Revisar');
    const text = textOf(root);
    expect(text).toContain('Qualificação comercial 4,5');
    expect(text).not.toContain('Correção técnica');
    expect(text).toContain('Oferta incorreta');
    expect(text).toContain('Tema novo');
  });

  it('does not save the comment twice when only the status fails', async () => {
    let isDown = true;
    serve({
      ...answers,
      update_status: ({ status }) =>
        isDown
          ? { status: 503, body: {} }
          : { body: { item: { ...review, review_comment: 'Bom', review_status: status } } },
    });
    const root = await open(QaScreen);
    await press(root, 'Revisar');
    await type(root, 'Bom');
    await press(root, 'Marcar como revisada');
    expect(textOf(root)).toContain('Não foi salvo.');
    isDown = false;
    await press(root, 'Marcar como revisada');
    expect(actions().filter(action => action === 'update_comment')).toHaveLength(1);
    expect(actions().filter(action => action === 'update_status')).toHaveLength(2);
  });
});

describe('Metrics', () => {
  const timing = { mediana_seg: 125, media_seg: 300, quantidade: 40 };
  it('shows the summary even when the agents fail', async () => {
    serve({
      resumo: () => ({
        body: {
          cards: { fila: timing, primeira_resposta: timing, resposta: timing },
          contadores: {
            sem_atendimento: 1,
            sem_resposta: 2,
            aguardando_agora: 3,
            fora_do_horario: 4,
          },
        },
      }),
      por_atendente: () => ({ status: 500, body: {} }),
    });
    const text = textOf(await open(MetricsScreen));
    expect(text).toContain('2 min');
    expect(text).toContain('Tentar de novo');
    expect(text).not.toContain('Encerramento');
  });
});

describe('Tracker Ads', () => {
  const funnelLead = {
    conversation_display_id: 88,
    touch_id: 1,
    person: 'Maria S.',
    first_touched_at: '2026-12-10T12:00:00Z',
    group: 'open',
    replied: false,
  };
  const zero = { conversations: 0, sales: 0, spend: 0, revenue: 0 };
  const funnel: Answers = {
    metrics: () => ({
      body: {
        currency: 'BRL',
        features: { business_type: 'clinic', value_months: 1, sale_source: 'kanban' },
        totals: zero,
        rows: [],
        by_day: [],
      },
    }),
    touches: () => ({
      body: {
        items: [{ ...funnelLead, group: 'won' }],
        total: 1,
        counts: { no_reply: 1, needs_stage: 0 },
        assignees: [],
        chat_fields: true,
      },
    }),
  };
  const reserve: Answers = {
    list: () => ({
      body: {
        items: [{ sk: 's1', conversation_id: 90, contact_name: 'João', kanban: null }],
        total: 1,
      },
    }),
    stats: () => ({ body: { stats: { total: 0 } } }),
  };

  it('uses the reserve, with one request, for the other accounts', async () => {
    serve(reserve);
    const root = await open(TrackerScreen);
    expect(actions()).toEqual(['list']);
    expect(textOf(root)).toContain('João');
    await press(root, 'Abrir conversa');
    expect(mockOpenConversation).toHaveBeenCalledWith('s1', 90);
  });

  it('goes back and forth between the tabs without asking again', async () => {
    serve(reserve);
    const root = await open(TrackerScreen);
    await press(root, 'Números');
    await press(root, 'Leads');
    await press(root, 'Números');
    expect(actions()).toEqual(['list', 'stats']);
    await press(root, 'Leads');
    expect(textOf(root)).toContain('João');
  });

  it('opens the funnel with the words of the business', async () => {
    mockSession = { ...mockSession, accountId: 41, isAdmin: false };
    serve(funnel);
    const text = textOf(await open(TrackerScreen));
    expect(actions()).toEqual(['metrics', 'touches']);
    expect(text).toContain('Fechou');
    expect(text).toContain('Sem resposta (1)');
  });

  it('falls to the reserve when the person may not see money, and does not ask again', async () => {
    mockSession = { ...mockSession, accountId: 4 };
    serve({
      ...reserve,
      metrics: () => ({ status: 403, body: { error: { code: 'money_forbidden' } } }),
    });
    const root = await open(TrackerScreen);
    await press(root, 'Números');
    expect(actions()).toEqual(['metrics', 'list', 'stats']);
    expect(textOf(root)).toContain('Nenhum lead de anúncio no período.');
  });

  it('keeps the leads, without asking for them again, while the numbers are retried', async () => {
    mockSession = { ...mockSession, accountId: 41 };
    let isDown = true;
    serve({
      ...funnel,
      metrics: body => (isDown ? { status: 503, body: {} } : funnel.metrics(body)),
    });
    const root = await open(TrackerScreen);
    await press(root, 'Números');
    isDown = false;
    await press(root, 'Tentar de novo');
    expect(actions()).toEqual(['metrics', 'touches', 'metrics']);
    expect(textOf(root)).toContain('Fechou');
  });

  it('says when the reply filter was not applied', async () => {
    mockSession = { ...mockSession, accountId: 41 };
    let hasChat = true;
    serve({
      ...funnel,
      touches: body => ({ body: { ...funnel.touches(body).body, chat_fields: hasChat } }),
    });
    const root = await open(TrackerScreen);
    hasChat = false;
    await press(root, 'Sem resposta (1)');
    expect(textOf(root)).toContain('não foi aplicado: a lista mostra todos');
  });

  it('shows the error instead of the numbers of another source', async () => {
    mockSession = { ...mockSession, accountId: 41 };
    serve({ ...funnel, metrics: () => ({ status: 503, body: { error: 'unavailable' } }) });
    const root = await open(TrackerScreen);
    expect(actions()).not.toContain('list');
    await press(root, 'Números');
    expect(textOf(root)).toContain('Algo deu errado');
  });
});
