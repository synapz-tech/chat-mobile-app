import type { BackofficeError } from './client';

export interface PageResult<Item, Meta> {
  items: Item[];
  total: number;
  meta: Meta;
}

export interface PagedState<Item, Meta> {
  /** Query the content belongs to; content of another query is never shown. */
  queryKey: string;
  items: Item[];
  total: number;
  meta: Meta | null;
  status: 'loading' | 'ready' | 'error';
  error: BackofficeError | null;
  isRefreshing: boolean;
  isLoadingMore: boolean;
  hasMoreFailed: boolean;
  isAtEnd: boolean;
}

export type PagedAction<Item, Meta> =
  | { type: 'started'; queryKey: string }
  | { type: 'refreshing' }
  | { type: 'loaded'; result: PageResult<Item, Meta> }
  | { type: 'failed'; error: BackofficeError }
  | { type: 'moreStarted' }
  | { type: 'moreLoaded'; items: Item[]; total: number; isAtEnd: boolean }
  | { type: 'moreFailed' }
  | { type: 'replaced'; items: Item[]; total: number }
  | { type: 'headerLoaded'; total: number; meta: Meta };

export function initialPagedState<Item, Meta>(queryKey: string): PagedState<Item, Meta> {
  return {
    queryKey,
    items: [],
    total: 0,
    meta: null,
    status: 'loading',
    error: null,
    isRefreshing: false,
    isLoadingMore: false,
    hasMoreFailed: false,
    isAtEnd: false,
  };
}

export function pagedReducer<Item, Meta>(
  state: PagedState<Item, Meta>,
  action: PagedAction<Item, Meta>,
): PagedState<Item, Meta> {
  switch (action.type) {
    case 'started':
      return initialPagedState(action.queryKey);
    case 'refreshing':
      return { ...state, isRefreshing: true, isLoadingMore: false, hasMoreFailed: false };
    case 'loaded':
      return {
        ...state,
        ...action.result,
        status: 'ready',
        error: null,
        isRefreshing: false,
        isLoadingMore: false,
        hasMoreFailed: false,
        isAtEnd: action.result.items.length >= action.result.total,
      };
    case 'failed':
      return { ...state, status: 'error', error: action.error, isRefreshing: false };
    case 'moreStarted':
      return { ...state, isLoadingMore: true, hasMoreFailed: false };
    case 'moreLoaded':
      return {
        ...state,
        items: action.items,
        total: action.total,
        isAtEnd: action.isAtEnd,
        isLoadingMore: false,
      };
    case 'moreFailed':
      return { ...state, isLoadingMore: false, hasMoreFailed: true };
    case 'replaced':
      return {
        ...state,
        items: action.items,
        total: action.total,
        isRefreshing: false,
        isLoadingMore: false,
        isAtEnd: action.items.length >= action.total,
      };
    case 'headerLoaded':
      return { ...state, total: action.total, meta: action.meta };
  }
}

/**
 * Next page of an API that pages by position. Counting what is on screen,
 * instead of the last page asked, means items that left the list after being
 * handled do not make the next page skip anyone. `after` is the last page that
 * brought nothing new.
 */
export function nextPage(count: number, pageSize: number, after = 0): number {
  return Math.max(Math.floor(count / pageSize) + 1, after + 1);
}

export function mergeByKey<Item>(
  current: Item[],
  incoming: Item[],
  keyOf: (item: Item) => string,
): Item[] {
  const known = new Set(current.map(keyOf));
  const added = incoming.filter(item => {
    const key = keyOf(item);
    if (known.has(key)) return false;
    known.add(key);
    return true;
  });
  return added.length > 0 ? [...current, ...added] : current;
}
