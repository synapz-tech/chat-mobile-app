import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';

import type { PageResult } from '../data/paged-list';
import { usePagedList, type PagedList } from '../use-paged-list';

interface Item {
  id: number;
  done?: boolean;
}
type Fetch = (page: number) => Promise<PageResult<Item, string>>;

const PAGE = 20;
const keyOf = (item: Item) => String(item.id);
const settle = () => act(async () => {});

let list: PagedList<Item, string>;
const Probe = ({ queryKey, fetchPage }: { queryKey: string; fetchPage: Fetch }) => {
  list = usePagedList({
    queryKey,
    enabled: true,
    pageSize: PAGE,
    keyOf,
    fetchPage,
    fetchHeader: async () => ({ total: 7, meta: 'header' }),
  });
  return null;
};

/** Server that pages by position over a queue that changes. */
const server = (queue: Item[]) =>
  jest.fn(async (page: number) => ({
    items: queue.slice((page - 1) * PAGE, page * PAGE),
    total: queue.length,
    meta: 'meta',
  }));

const people = (count: number): Item[] => Array.from({ length: count }, (_, id) => ({ id }));

const mount = async (fetchPage: Fetch, queryKey = 'a') => {
  let renderer!: TestRenderer.ReactTestRenderer;
  await act(async () => {
    renderer = TestRenderer.create(<Probe queryKey={queryKey} fetchPage={fetchPage} />);
  });
  return renderer;
};

const loadAll = async () => {
  for (let guard = 0; guard < 10 && !list.isAtEnd; guard += 1) {
    await act(async () => list.loadMore());
  }
};

describe('usePagedList', () => {
  it('asks for one page when it opens', async () => {
    const fetchPage = server(people(50));
    await mount(fetchPage);
    expect(fetchPage.mock.calls).toEqual([[1]]);
    expect(list).toMatchObject({ status: 'ready', total: 50, meta: 'meta' });
  });

  it('does not skip anyone after items leave the list', async () => {
    const queue = people(50);
    await mount(server(queue));
    for (const id of [3, 7, 11]) {
      queue.splice(
        queue.findIndex(item => item.id === id),
        1,
      );
      act(() => list.applyUpdate({ id, done: true }, false));
    }
    expect(list.items).toHaveLength(17);
    expect(list.total).toBe(47);
    await loadAll();
    expect(list.items.map(item => item.id).sort((a, b) => a - b)).toEqual(
      queue.map(item => item.id),
    );
  });

  it('gets past a page that only repeats when new people arrive on top', async () => {
    const queue = people(45);
    await mount(server(queue));
    queue.unshift({ id: 900 });
    await loadAll();
    const ids = new Set(list.items.map(item => item.id));
    expect(people(45).every(item => ids.has(item.id))).toBe(true);
  });

  it('ignores the late answer of the previous query', async () => {
    let answerOld!: (result: PageResult<Item, string>) => void;
    const renderer = await mount(() => new Promise(resolve => (answerOld = resolve)));
    await act(async () => {
      renderer.update(<Probe queryKey="b" fetchPage={server([{ id: 2 }])} />);
    });
    await act(async () => answerOld({ items: [{ id: 1 }], total: 1, meta: 'old' }));
    expect(list.items).toEqual([{ id: 2 }]);
  });

  it('keeps the item in place when it still belongs', async () => {
    await mount(server(people(3)));
    act(() => list.applyUpdate({ id: 1, done: true }, true));
    expect(list.items).toEqual([{ id: 0 }, { id: 1, done: true }, { id: 2 }]);
  });

  it('keeps the list when the next page fails, and tries again on request', async () => {
    const good = server(people(30));
    const fetchPage = jest.fn(good);
    await mount(fetchPage);
    fetchPage.mockRejectedValueOnce(new Error('down'));
    await act(async () => list.loadMore());
    expect(list).toMatchObject({ hasMoreFailed: true, status: 'ready' });
    expect(list.items).toHaveLength(20);
    await act(async () => list.loadMore());
    expect(list.items).toHaveLength(30);
  });

  it('refreshes only the totals after a change', async () => {
    const fetchPage = server(people(3));
    await mount(fetchPage);
    act(() => list.refreshHeader());
    await settle();
    expect(list).toMatchObject({ total: 7, meta: 'header' });
    expect(fetchPage).toHaveBeenCalledTimes(1);
  });
});
