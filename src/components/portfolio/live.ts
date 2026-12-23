"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useMemo, useSyncExternalStore } from "react";
import { get } from "@/hooks/queries";
import { fmtDate, fmtDay } from "@/lib/format";
import type { StockQuote } from "@/types/market";

const never = () => () => {};

/**
 * False on the server and for the first paint, true once saved data from this
 * browser can be shown. Both sides then start from the same markup.
 */
export function useSaved(): boolean {
  return useSyncExternalStore(never, () => true, () => false);
}

export interface LiveQuotes {
  of: (symbol: string) => StockQuote | undefined;
  /** Nothing has arrived yet */
  first: boolean;
  /** A price that is missing may still arrive */
  waiting: boolean;
  /** A request is on its way */
  busy: boolean;
  updatedAt: number;
  retry: () => void;
}

/** Live prices that stay on screen while a changed list is asked for again. */
export function useLiveQuotes(symbols: string[]): LiveQuotes {
  const { data, isPending, isPlaceholderData, isFetching, dataUpdatedAt, refetch } = useQuery({
    queryKey: ["quotes", ...symbols],
    queryFn: () => get<StockQuote[]>(`/api/quotes?symbols=${encodeURIComponent(symbols.join(","))}`),
    enabled: symbols.length > 0,
    refetchInterval: 45_000,
    placeholderData: keepPreviousData,
  });
  return useMemo(() => {
    const map = new Map((data ?? []).map((q) => [q.symbol, q]));
    return {
      of: (symbol) => map.get(symbol),
      first: isPending,
      waiting: isPending || isPlaceholderData,
      busy: isFetching,
      updatedAt: dataUpdatedAt,
      retry: () => void refetch(),
    };
  }, [data, isPending, isPlaceholderData, isFetching, dataUpdatedAt, refetch]);
}

/** "today", or "on 22 Dec" when the latest prices are from an earlier day. */
export function dayWords(quotes: StockQuote[]): string {
  const last = Math.max(0, ...quotes.map((q) => q.asOf ?? 0));
  if (!last) return "in the latest session";
  return fmtDate(last) === fmtDate(Date.now()) ? "today" : `on ${fmtDay(last)}`;
}
