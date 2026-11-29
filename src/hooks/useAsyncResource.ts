"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export interface UseAsyncResourceResult<T> {
  data: T;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

/**
 * Sincroniza datos asíncronos desde RPC sin disparar setState síncrono en efectos
 * y evitando duplicar lógica de carga/error/cancelación en los hooks.
 */
export function useAsyncResource<T>(
  initialValue: T,
  enabled: boolean,
  fetcher: () => Promise<T>,
  errorMessage: string,
): UseAsyncResourceResult<T> {
  const [data, setData] = useState<T>(initialValue);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestIdRef = useRef(0);

  const runFetch = useCallback(async () => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;

    if (!enabled) {
      setData(initialValue);
      setError(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const next = await fetcher();
      if (requestIdRef.current === requestId) {
        setData(next);
      }
    } catch {
      if (requestIdRef.current === requestId) {
        setError(errorMessage);
      }
    } finally {
      if (requestIdRef.current === requestId) {
        setLoading(false);
      }
    }
  }, [enabled, errorMessage, fetcher, initialValue]);

  useEffect(() => {
    let active = true;
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;

    Promise.resolve()
      .then(async () => {
        if (!active) return;
        if (!enabled) {
          setData(initialValue);
          setError(null);
          setLoading(false);
          return;
        }
        setLoading(true);
        setError(null);
        const next = await fetcher();
        if (active && requestIdRef.current === requestId) {
          setData(next);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active && requestIdRef.current === requestId) {
          setError(errorMessage);
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [enabled, errorMessage, fetcher, initialValue]);

  return {
    data,
    loading,
    error,
    refresh: runFetch,
  };
}
