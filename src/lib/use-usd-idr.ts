"use client";

import { useEffect, useState } from "react";

/** Latest USD -> IDR reference rate and its change from the previous working day. */
export type UsdIdr = {
  rate: number;
  /** Percent change versus the previous published rate. */
  change: number;
  /** ISO date of the rate (ECB publishes on working days only). */
  date: string;
};

const CACHE_KEY = "usd-idr-v1";
const CACHE_MS = 6 * 60 * 60 * 1000;
const TIMEOUT_MS = 5000;

type Cached = { at: number; value: UsdIdr };

function readCache(): UsdIdr | null {
  try {
    const cached = JSON.parse(localStorage.getItem(CACHE_KEY) ?? "null") as Cached | null;
    return cached && Date.now() - cached.at < CACHE_MS ? cached.value : null;
  } catch {
    return null;
  }
}

/**
 * Fetches the rate in the visitor's browser (the site is a static export, so a
 * build-time value would go stale). Frankfurter serves European Central Bank
 * reference rates for free, without a key, with CORS enabled. Results are
 * cached for a few hours; on any failure the hook simply returns null and the
 * caller shows the date alone.
 */
export function useUsdIdr(): UsdIdr | null {
  const [value, setValue] = useState<UsdIdr | null>(null);

  useEffect(() => {
    const cached = readCache();
    if (cached) {
      const id = window.setTimeout(() => setValue(cached), 0);
      return () => window.clearTimeout(id);
    }

    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), TIMEOUT_MS);
    // Two weeks back always holds at least two working days, even over holidays.
    const start = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

    fetch(`https://api.frankfurter.dev/v1/${start}..?base=USD&symbols=IDR`, { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error(String(response.status)))))
      .then((data: { rates?: Record<string, { IDR?: number }> }) => {
        const days = Object.entries(data.rates ?? {})
          .filter(([, rates]) => typeof rates.IDR === "number")
          .sort(([a], [b]) => a.localeCompare(b));
        const latest = days.at(-1);
        const previous = days.at(-2);
        if (!latest) {
          return;
        }
        const rate = latest[1].IDR as number;
        const before = previous?.[1].IDR;
        const next: UsdIdr = {
          rate,
          change: before ? ((rate - before) / before) * 100 : 0,
          date: latest[0],
        };
        try {
          localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), value: next } satisfies Cached));
        } catch {
          // Storage full or blocked: just skip the cache.
        }
        setValue(next);
      })
      .catch(() => {
        // Offline, blocked or timed out: the pill keeps showing the date only.
      })
      .finally(() => window.clearTimeout(timeout));

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, []);

  return value;
}
