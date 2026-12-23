import type { Candle } from "@/types/market";

/** Client-safe config + types for the intraday engine (no server imports). */

export interface TradeableIndex {
  key: string;
  label: string;
  symbol: string;
  derivative: string;
  lotSize: number;
  /** A change the exchange has announced: the size of the nearest contract from this day on */
  nextLot?: { from: string; size: number };
}

/**
 * Lot sizes were checked on 23 December 2026. In the exchange's futures data,
 * volume divided by contracts traded gives the lot.
 */
export const TRADEABLE_INDICES: TradeableIndex[] = [
  { key: "NIFTY", label: "NIFTY 50", symbol: "NIFTY 50", derivative: "NIFTY", lotSize: 65 },
  { key: "BANKNIFTY", label: "NIFTY BANK", symbol: "NIFTY BANK", derivative: "BANKNIFTY", lotSize: 30 },
  { key: "FINNIFTY", label: "NIFTY FIN SERVICE", symbol: "NIFTY FIN SERVICE", derivative: "FINNIFTY", lotSize: 60 },
  { key: "MIDCPNIFTY", label: "NIFTY MIDCAP SELECT", symbol: "NIFTY MIDCAP SELECT", derivative: "MIDCPNIFTY", lotSize: 120 },
  // BSE notice 20260930-58: 25 for contracts that expire from January 2027.
  {
    key: "SENSEX",
    label: "SENSEX",
    symbol: "SENSEX",
    derivative: "SENSEX (BSE)",
    lotSize: 20,
    nextLot: { from: "2027-01-01", size: 25 },
  },
];

/** The lot of the nearest contract on a day written as 2026-12-23. */
export function lotOn(idx: TradeableIndex, day: string): number {
  return idx.nextLot && day >= idx.nextLot.from ? idx.nextLot.size : idx.lotSize;
}

export interface IntradayLevels {
  pivot: number;
  bc: number; // CPR bottom
  tc: number; // CPR top
  r1: number;
  r2: number;
  r3: number;
  s1: number;
  s2: number;
  s3: number;
  orHigh?: number; // opening range (first 15 min)
  orLow?: number;
  dayHigh?: number;
  dayLow?: number;
  ema20?: number;
}

export interface TradePlan {
  direction: "LONG" | "SHORT" | "WAIT";
  instrument: string;
  lotSize: number;
  entry: number;
  stop: number;
  target1: number;
  target2: number;
  riskPoints: number;
  rewardPoints: number;
  rrRatio: number;
  profitAtT1PerLot: number;
  profitAtT2PerLot: number;
  lossAtStopPerLot: number;
  comment: string;
}

export interface IntradayAnalysis {
  key: string;
  label: string;
  derivative: string;
  last: number;
  changePercent: number;
  marketOpen: boolean;
  basisSession: { date: string; high: number; low: number; close: number };
  levels: IntradayLevels;
  bias: "bullish" | "bearish" | "neutral";
  biasReason: string;
  plan: TradePlan;
  candles: Candle[]; // current/last session 5m candles for the chart
  generatedAt: number;
}
