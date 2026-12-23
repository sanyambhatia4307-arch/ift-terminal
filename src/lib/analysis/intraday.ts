import {
  TRADEABLE_INDICES,
  lotOn,
  type IntradayAnalysis,
  type IntradayLevels,
  type TradeableIndex,
  type TradePlan,
} from "@/lib/analysis/intraday-types";
import { fmt } from "@/lib/format";
import { getChart, getMarketStatus, getQuote } from "@/lib/market";
import type { Candle } from "@/types/market";

/**
 * Levels and a trade plan for index derivatives within a day. Free feeds carry
 * no volume for an index, so this uses what traders use without it: pivots, the
 * middle band (CPR), the opening range and a 20 bar average. The settings and
 * result types live in intraday-types.ts, which the browser can import.
 */

function istDay(epochSeconds: number): string {
  return new Date(epochSeconds * 1000).toLocaleDateString("en-CA", {
    timeZone: "Asia/Kolkata",
  });
}

function groupBySession(candles: Candle[]): Array<{ date: string; candles: Candle[] }> {
  const groups: Array<{ date: string; candles: Candle[] }> = [];
  for (const c of candles) {
    const date = istDay(c.time);
    const last = groups[groups.length - 1];
    if (last && last.date === date) last.candles.push(c);
    else groups.push({ date, candles: [c] });
  }
  return groups;
}

function ema(values: number[], period: number): number | undefined {
  if (values.length < period) return undefined;
  const k = 2 / (period + 1);
  let e = values[0];
  for (let i = 1; i < values.length; i++) e = values[i] * k + e * (1 - k);
  return e;
}

const round = (n: number) => Math.round(n * 100) / 100;

export async function buildIntradayAnalysis(key: string): Promise<IntradayAnalysis> {
  const idx = TRADEABLE_INDICES.find((i) => i.key === key.toUpperCase());
  if (!idx) throw new Error(`Unknown tradeable index: ${key}`);

  const [chart, status, daily, quote] = await Promise.all([
    getChart(idx.symbol, "5d", "5m"),
    getMarketStatus().catch(() => null),
    getChart(idx.symbol, "1mo", "1d").catch(() => null),
    getQuote(idx.symbol).catch(() => null),
  ]);
  const sessions = groupBySession(chart.candles);
  if (sessions.length < 2) throw new Error("Insufficient intraday history");

  // During market hours the last group is the live session and pivots come
  // from the prior day. When closed, and in the minutes before the first bar of
  // a day arrives, the last full session is the basis for the coming levels.
  const newest = sessions[sessions.length - 1];
  const marketOpen = (status?.isOpen ?? false) && newest.date === istDay(Date.now() / 1000);
  const current = marketOpen ? newest : null;
  const basis = marketOpen ? sessions[sessions.length - 2] : newest;

  // The official daily bar where there is one. The last five minute bar of a
  // day is not its close, which the exchange averages over the final half hour.
  const day = daily?.candles.find((c) => istDay(c.time) === basis.date);
  const bHigh = day?.high ?? Math.max(...basis.candles.map((c) => c.high));
  const bLow = day?.low ?? Math.min(...basis.candles.map((c) => c.low));
  const bClose =
    day?.close ?? (marketOpen ? quote?.previousClose : undefined) ?? basis.candles[basis.candles.length - 1].close;

  const pivot = (bHigh + bLow + bClose) / 3;
  const bc = (bHigh + bLow) / 2;
  const tc = 2 * pivot - bc;
  const range = bHigh - bLow;

  const display = newest;
  const closes = display.candles.map((c) => c.close);
  const last = closes[closes.length - 1];
  const previousClose = quote?.previousClose ?? sessions[sessions.length - 2].candles.at(-1)!.close;

  const orCandles = current?.candles.slice(0, 3); // first 3 × 5m = 15 min
  const levels: IntradayLevels = {
    pivot: round(pivot),
    bc: round(Math.min(bc, tc)),
    tc: round(Math.max(bc, tc)),
    r1: round(2 * pivot - bLow),
    r2: round(pivot + range),
    r3: round(bHigh + 2 * (pivot - bLow)),
    s1: round(2 * pivot - bHigh),
    s2: round(pivot - range),
    s3: round(bLow - 2 * (bHigh - pivot)),
    orHigh: orCandles ? round(Math.max(...orCandles.map((c) => c.high))) : undefined,
    orLow: orCandles ? round(Math.min(...orCandles.map((c) => c.low))) : undefined,
    dayHigh: current ? round(Math.max(...current.candles.map((c) => c.high))) : undefined,
    dayLow: current ? round(Math.min(...current.candles.map((c) => c.low))) : undefined,
    ema20: ema(closes, 20) ? round(ema(closes, 20)!) : undefined,
  };

  // Which way it leans: beyond the middle band, with the 20 bar average in
  // agreement. Early in the day that average does not exist, so the band decides.
  const { ema20 } = levels;
  const above = last > levels.tc;
  const below = last < levels.bc;
  const agrees = ema20 === undefined || (above ? last > ema20 : last < ema20);
  const place = above ? "above" : "below";
  const bias: IntradayAnalysis["bias"] = !agrees ? "neutral" : above ? "bullish" : below ? "bearish" : "neutral";
  const biasReason =
    !above && !below
      ? "The price is inside the middle band, so neither buyers nor sellers are in control."
      : ema20 === undefined
        ? `The price is ${place} the middle band. The average of the last 20 bars is not ready yet, so this rests on the band alone.`
        : agrees
          ? `The price is ${place} the middle band and ${place} the average of the last 20 five minute bars.`
          : `The price is ${place} the middle band but ${above ? "below" : "above"} the average of the last 20 five minute bars, so the two signs disagree.`;

  const narrow = Math.abs(tc - bc) / pivot < 0.0015;
  const after =
    `${narrow ? "The middle band is narrow, which some traders read as a sign of a one way day. " : ""}` +
    "Once target 1 is reached, move the stop to your entry price.";

  const lot = lotOn(idx, istDay(Date.now() / 1000));

  let plan: TradePlan;
  if (bias === "bullish") {
    const entry = round(Math.max(last, levels.orHigh ?? last));
    const stop = round(Math.max(levels.bc, levels.orLow ?? levels.s1, levels.s1));
    // The nearest resistances above the entry. Past the last one, nothing is left to aim for.
    const [target1 = levels.r3, target2 = target1] = [levels.r1, levels.r2, levels.r3].filter((l) => l > entry);
    plan = buildPlanNumbers("LONG", idx, lot, entry, stop, target1, target2,
      `Buy ${idx.derivative} futures, or a call option near the current price, only while the price is above ${fmt(entry, 0)}. ${after}`);
  } else if (bias === "bearish") {
    const entry = round(Math.min(last, levels.orLow ?? last));
    const stop = round(Math.min(levels.tc, levels.orHigh ?? levels.r1, levels.r1));
    const [target1 = levels.s3, target2 = target1] = [levels.s1, levels.s2, levels.s3].filter((l) => l < entry);
    plan = buildPlanNumbers("SHORT", idx, lot, entry, stop, target1, target2,
      `Sell ${idx.derivative} futures, or buy a put option near the current price, only while the price is below ${fmt(entry, 0)}. ${after}`);
  } else {
    // No side yet: entry and stop hold the two edges of the middle band.
    const entry = round(levels.tc);
    const stop = round(levels.bc);
    plan = buildPlanNumbers("WAIT", idx, lot, entry, stop, levels.r1, levels.r2,
      `The rules call a buy when a five minute bar closes above ${fmt(levels.tc, 0)}, with resistance 1 as the first target. ` +
      `They call a sell when a bar closes below ${fmt(levels.bc, 0)}, with support 1 as the first target. ` +
      "The average of the last 20 bars has to agree. Until then, there is no trade.");
  }

  return {
    key: idx.key,
    label: idx.label,
    derivative: idx.derivative,
    last: round(last),
    changePercent: round((last / previousClose - 1) * 100),
    marketOpen,
    basisSession: { date: basis.date, high: round(bHigh), low: round(bLow), close: round(bClose) },
    levels,
    bias,
    biasReason,
    plan,
    candles: display.candles,
    generatedAt: Date.now(),
  };
}

function buildPlanNumbers(
  direction: TradePlan["direction"],
  idx: TradeableIndex,
  lotSize: number,
  entry: number,
  stop: number,
  target1: number,
  target2: number,
  comment: string
): TradePlan {
  const sign = direction === "SHORT" ? -1 : 1;
  const riskPoints = round(Math.abs(entry - stop));
  const rewardPoints = round(Math.abs(target1 - entry));
  return {
    direction,
    instrument:
      direction === "LONG"
        ? `${idx.derivative} futures, or a call option near the current price`
        : direction === "SHORT"
          ? `${idx.derivative} futures, or a put option near the current price`
          : `${idx.derivative} futures or options, once there is a signal`,
    lotSize,
    entry,
    stop,
    target1,
    target2,
    riskPoints,
    rewardPoints,
    rrRatio: riskPoints > 0 ? round(rewardPoints / riskPoints) : 0,
    profitAtT1PerLot: round(sign * (target1 - entry) * lotSize),
    profitAtT2PerLot: round(sign * (target2 - entry) * lotSize),
    lossAtStopPerLot: round(Math.abs(entry - stop) * lotSize),
    comment,
  };
}
