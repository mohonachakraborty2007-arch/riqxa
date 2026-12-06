"use client";

import { useEffect, useRef, useState } from "react";
import { toAdminError, type AdminApiError } from "@/lib/adminApi";

type Result<T> = { key: string } & ({ ok: true; data: T } | { ok: false; error: AdminApiError });

/**
 * Loads data for a page. Change `key` to load again (for example a new page number).
 * While a request is running, `loading` is true. `reload()` retries.
 */
export function useAdminQuery<T>(key: string, load: () => Promise<T>) {
  const [tick, setTick] = useState(0);
  const [result, setResult] = useState<Result<T> | null>(null);
  const loadRef = useRef(load);
  useEffect(() => {
    loadRef.current = load;
  });

  const requestKey = `${key}#${tick}`;

  useEffect(() => {
    let cancelled = false;
    loadRef.current().then(
      (data) => {
        if (!cancelled) setResult({ key: requestKey, ok: true, data });
      },
      (error) => {
        if (!cancelled) setResult({ key: requestKey, ok: false, error: toAdminError(error) });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [requestKey]);

  const current = result && result.key === requestKey ? result : null;
  return {
    loading: current === null,
    data: current?.ok ? current.data : null,
    error: current && !current.ok ? current.error : null,
    reload: () => setTick((t) => t + 1),
  };
}
