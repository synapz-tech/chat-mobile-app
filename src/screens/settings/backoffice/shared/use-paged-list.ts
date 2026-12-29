import { useCallback, useEffect, useMemo, useReducer, useRef } from 'react';

import { toBackofficeError } from './data/client';
import {
  initialPagedState,
  mergeByKey,
  nextPage,
  pagedReducer,
  type PagedAction,
  type PagedState,
  type PageResult,
} from './data/paged-list';

const MAX_REPEATED_PAGES = 3;

interface Options<Item, Meta> {
  /** Account and filters. A new value drops the content and loads again. */
  queryKey: string;
  enabled: boolean;
  pageSize: number;
  keyOf: (item: Item) => string;
  fetchPage: (page: number) => Promise<PageResult<Item, Meta>>;
  /** Totals only, after a change made here. */
  fetchHeader?: () => Promise<{ total: number; meta: Meta }>;
}

export interface PagedList<Item, Meta> extends PagedState<Item, Meta> {
  refresh: () => void;
  loadMore: () => void;
  /** Puts the item the API returned back in the list, or takes it out. */
  applyUpdate: (item: Item, belongs: boolean) => void;
  refreshHeader: () => void;
}

export function usePagedList<Item, Meta>(options: Options<Item, Meta>): PagedList<Item, Meta> {
  const { queryKey, enabled } = options;
  const [stored, dispatch] = useReducer(
    pagedReducer as (
      state: PagedState<Item, Meta>,
      action: PagedAction<Item, Meta>,
    ) => PagedState<Item, Meta>,
    queryKey,
    initialPagedState<Item, Meta>,
  );
  const state = useMemo(
    () => (stored.queryKey === queryKey ? stored : initialPagedState<Item, Meta>(queryKey)),
    [stored, queryKey],
  );

  const latest = useRef({ options, state });
  latest.current = { options, state };
  // Bumped whenever answers still on the way stop being valid.
  const generation = useRef(0);
  const isBusy = useRef(false);
  const headerRequest = useRef(0);

  const loadFirst = useCallback(() => {
    const own = ++generation.current;
    isBusy.current = true;
    latest.current.options
      .fetchPage(1)
      .then(result => {
        if (own === generation.current) dispatch({ type: 'loaded', result });
      })
      .catch(error => {
        if (own === generation.current) {
          dispatch({ type: 'failed', error: toBackofficeError(error) });
        }
      })
      .finally(() => {
        if (own === generation.current) isBusy.current = false;
      });
  }, []);

  useEffect(() => {
    dispatch({ type: 'started', queryKey });
    if (enabled) loadFirst();
    return () => {
      generation.current += 1;
      isBusy.current = false;
    };
  }, [enabled, queryKey, loadFirst]);

  const refresh = useCallback(() => {
    const { state: current, options: now } = latest.current;
    if (!now.enabled) return;
    if (current.status === 'ready') dispatch({ type: 'refreshing' });
    else dispatch({ type: 'started', queryKey: now.queryKey });
    loadFirst();
  }, [loadFirst]);

  const loadNext = useCallback(async () => {
    const { state: current, options: now } = latest.current;
    if (isBusy.current || current.status !== 'ready' || current.isAtEnd) return;
    isBusy.current = true;
    const own = generation.current;
    dispatch({ type: 'moreStarted' });
    try {
      let after = 0;
      for (let attempt = 0; attempt < MAX_REPEATED_PAGES; attempt += 1) {
        const page = nextPage(current.items.length, now.pageSize, after);
        const result = await now.fetchPage(page);
        if (own !== generation.current) return;
        const items = mergeByKey(current.items, result.items, now.keyOf);
        const isEnd = result.items.length === 0 || page * now.pageSize >= result.total;
        if (items !== current.items || isEnd) {
          dispatch({ type: 'moreLoaded', items, total: result.total, isAtEnd: isEnd });
          return;
        }
        after = page;
      }
      dispatch({ type: 'moreFailed' });
    } catch {
      if (own === generation.current) dispatch({ type: 'moreFailed' });
    } finally {
      if (own === generation.current) isBusy.current = false;
    }
  }, []);

  const loadMore = useCallback(() => {
    loadNext();
  }, [loadNext]);

  const applyUpdate = useCallback((item: Item, belongs: boolean) => {
    const { state: current, options: now } = latest.current;
    const key = now.keyOf(item);
    if (!current.items.some(existing => now.keyOf(existing) === key)) return;
    // Positions changed on the server: a page on the way could skip someone.
    generation.current += 1;
    isBusy.current = false;
    const items = belongs
      ? current.items.map(existing => (now.keyOf(existing) === key ? item : existing))
      : current.items.filter(existing => now.keyOf(existing) !== key);
    dispatch({ type: 'replaced', items, total: current.total - (belongs ? 0 : 1) });
  }, []);

  const refreshHeader = useCallback(() => {
    const { options: now } = latest.current;
    const own = ++headerRequest.current;
    now
      .fetchHeader?.()
      .then(({ total, meta }) => {
        const isCurrent =
          own === headerRequest.current && latest.current.options.queryKey === now.queryKey;
        if (isCurrent) dispatch({ type: 'headerLoaded', total, meta });
      })
      // The change was saved; old totals are corrected on the next load.
      .catch(() => {});
  }, []);

  return { ...state, refresh, loadMore, applyUpdate, refreshHeader };
}
