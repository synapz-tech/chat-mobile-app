import { useCallback, useEffect, useRef, useState } from 'react';

import { toBackofficeError, type BackofficeError } from './data/client';

interface Options<Data> {
  queryKey: string;
  enabled: boolean;
  load: () => Promise<Data>;
}

interface Stored<Data> {
  queryKey: string;
  data: Data | null;
  error: BackofficeError | null;
  isLoading: boolean;
}

export interface Remote<Data> {
  data: Data | null;
  error: BackofficeError | null;
  isLoading: boolean;
  reload: () => void;
}

/** One read per key. Reloading keeps the current data on screen. */
export function useRemote<Data>({ queryKey, enabled, load }: Options<Data>): Remote<Data> {
  const [stored, setStored] = useState<Stored<Data>>({
    queryKey,
    data: null,
    error: null,
    isLoading: enabled,
  });
  const latest = useRef({ load, queryKey, enabled });
  latest.current = { load, queryKey, enabled };
  const generation = useRef(0);

  const reload = useCallback(() => {
    const { load: run, queryKey: key, enabled: canRun } = latest.current;
    if (!canRun) return;
    const own = ++generation.current;
    setStored(previous => ({
      queryKey: key,
      data: previous.queryKey === key ? previous.data : null,
      error: null,
      isLoading: true,
    }));
    run()
      .then(data => {
        if (own === generation.current) {
          setStored({ queryKey: key, data, error: null, isLoading: false });
        }
      })
      .catch(error => {
        if (own === generation.current) {
          setStored(previous => ({
            ...previous,
            error: toBackofficeError(error),
            isLoading: false,
          }));
        }
      });
  }, []);

  useEffect(() => {
    reload();
    return () => {
      generation.current += 1;
    };
  }, [enabled, queryKey, reload]);

  if (stored.queryKey !== queryKey) {
    return { data: null, error: null, isLoading: enabled, reload };
  }
  return { data: stored.data, error: stored.error, isLoading: stored.isLoading, reload };
}
