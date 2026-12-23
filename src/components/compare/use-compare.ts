"use client";

import { useQueries } from "@tanstack/react-query";
import { get } from "@/hooks/queries";
import type { AnalysisResult } from "@/lib/analysis/engine";
import { SERIES } from "@/lib/colour";
import { companyName, shortName } from "@/lib/names";
import type { ChartResult, FundamentalsData, StockQuote } from "@/types/market";

export const MOST = SERIES.length;

/** A stock on the page. Its slot fixes its colour for as long as it stays. */
export interface Pick {
  symbol: string;
  slot: number;
  name?: string;
}

interface Part<T> {
  data?: T;
  isLoading: boolean;
  error: Error | null;
}

export interface Stock {
  symbol: string;
  colour: string;
  /** Full name, and the short one for tight places */
  name: string;
  short: string;
  quote: Part<StockQuote>;
  company: Part<FundamentalsData>;
  chart: Part<ChartResult>;
  analysis: Part<AnalysisResult>;
}

/** Everything the page needs for each stock. The keys match hooks/queries, so the stock pages share the cache. */
export function useCompare(picks: Pick[]): Stock[] {
  const path = (p: Pick) => encodeURIComponent(p.symbol);
  const quotes = useQueries({
    queries: picks.map((p) => ({
      queryKey: ["quote", p.symbol],
      queryFn: () => get<StockQuote>(`/api/quote/${path(p)}`),
      refetchInterval: 45_000,
    })),
  });
  const companies = useQueries({
    queries: picks.map((p) => ({
      queryKey: ["fundamentals", p.symbol],
      queryFn: () => get<FundamentalsData>(`/api/fundamentals/${path(p)}`),
      staleTime: 60 * 60 * 1000,
      retry: 1,
    })),
  });
  const charts = useQueries({
    queries: picks.map((p) => ({
      queryKey: ["chart", p.symbol, "1y", "1d"],
      queryFn: () => get<ChartResult>(`/api/chart/${path(p)}?range=1y&interval=1d`),
      staleTime: 10 * 60 * 1000,
      retry: 1,
    })),
  });
  const analyses = useQueries({
    queries: picks.map((p) => ({
      queryKey: ["analysis", p.symbol],
      queryFn: () => get<AnalysisResult>(`/api/analysis/${path(p)}`),
      staleTime: 10 * 60 * 1000,
      retry: 1,
    })),
  });

  return picks.map((p, i) => {
    const feed = p.name ?? quotes[i].data?.name;
    return {
      symbol: p.symbol,
      colour: SERIES[p.slot],
      name: companyName(p.symbol, feed),
      short: shortName(p.symbol, feed),
      quote: quotes[i],
      company: companies[i],
      chart: charts[i],
      analysis: analyses[i],
    };
  });
}
