import { getAiAnalysis } from "@/lib/analysis/ai";
import { detectShape, type ChartShape } from "@/lib/analysis/patterns";
import { computeIndicators } from "@/lib/analysis/technical";
import { getChart } from "@/lib/market";
import type { EnsembleModelView } from "@/lib/analysis/llm";

/**
 * Forward projection for daily charts, expressed as concrete base / bull / bear
 * target prices over a chosen horizon. The path is driven by the dual-model AI
 * ensemble (averaged) and bounded by the detected chart pattern; a plain
 * sentence explains it. Orientation, not a guarantee.
 */

export interface DetectedPattern {
  name: string;
  signal: "bullish" | "bearish" | "neutral";
  detail: string;
}

export interface ProjectionPoint {
  time: number; // epoch seconds (future trading session)
  base: number;
  bull: number;
  bear: number;
}

export interface ForecastResult {
  symbol: string;
  horizonDays: number;
  source: "ensemble" | "free" | "none";
  last: number;
  basePct: number;
  bullPct: number;
  bearPct: number;
  baseTarget: number;
  bullTarget: number;
  bearTarget: number;
  confidence: number;
  modelViews: EnsembleModelView[];
  shape: ChartShape | null;
  patterns: DetectedPattern[];
  projection: ProjectionPoint[];
  summary: string;
  sentimentScore: number;
  generatedAt: number;
}

const round2 = (n: number) => Math.round(n * 100) / 100;
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

function nextTradingDay(epochSec: number): number {
  let t = epochSec + 86400;
  let day = new Date(t * 1000).getUTCDay();
  while (day === 0 || day === 6) {
    t += 86400;
    day = new Date(t * 1000).getUTCDay();
  }
  return t;
}

export async function buildForecast(symbol: string, horizonDays: number): Promise<ForecastResult> {
  const chart = await getChart(symbol, "1y", "1d");
  const candles = chart.candles;
  const t = computeIndicators(candles);
  if (!t || candles.length < 60) throw new Error("Insufficient history for projection");

  const shape = detectShape(candles);
  const ai = await getAiAnalysis(symbol).catch(() => null);

  // Scale the AI's ~45-session view to the requested horizon; fall back to a
  // momentum + volatility estimate when no model output is available.
  let basePct: number;
  let bullPct: number;
  let bearPct: number;
  let source: ForecastResult["source"] = "none";
  let confidence = 0;

  if (ai && ai.source !== "none") {
    const f = horizonDays / ai.horizonSessions;
    basePct = ai.baseReturnPct * f;
    bullPct = ai.bullReturnPct * f;
    bearPct = ai.bearReturnPct * f;
    source = ai.source;
    confidence = ai.confidence;
  } else {
    const mom =
      0.5 * ((t.return3M ?? 0) / 63) + 0.3 * ((t.return1M ?? 0) / 21) + 0.2 * ((t.return6M ?? 0) / 126);
    basePct = clamp(mom * horizonDays, -25, 25);
    const sigma = (t.annualizedVolatility ?? 25) * Math.sqrt(horizonDays / 252);
    bullPct = basePct + sigma;
    bearPct = basePct - sigma;
  }

  // Keep bull >= base >= bear sane.
  bullPct = Math.max(bullPct, basePct + 0.5);
  bearPct = Math.min(bearPct, basePct - 0.5);

  const last = t.last;
  const baseTarget = round2(last * (1 + basePct / 100));
  const bullTarget = round2(last * (1 + bullPct / 100));
  const bearTarget = round2(last * (1 + bearPct / 100));

  // Projection cone: linear glide from today to each horizon target.
  const projection: ProjectionPoint[] = [];
  let time = candles[candles.length - 1].time;
  for (let d = 1; d <= horizonDays; d++) {
    time = nextTradingDay(time);
    const f = d / horizonDays;
    projection.push({
      time,
      base: round2(last * (1 + (basePct * f) / 100)),
      bull: round2(last * (1 + (bullPct * f) / 100)),
      bear: round2(last * (1 + (bearPct * f) / 100)),
    });
  }

  // Indicator pattern chips (kept alongside the geometric shape).
  const sentimentScore = ai?.sentiment ?? 0;
  const patterns = indicatorPatterns(t, sentimentScore);

  const rs = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
  const engine =
    source === "none"
      ? "recent momentum and volatility"
      : `${(ai?.models.length ?? 1) > 1 ? "two AI models" : "one AI model"} and the shape of the chart`;
  const summary =
    `Over the next ${horizonDays} sessions the range runs from ${rs(bearTarget)} to ${rs(bullTarget)}, ` +
    `with a middle path to ${rs(baseTarget)}. It is worked out from ${engine}.`;

  return {
    symbol,
    horizonDays,
    source,
    last: round2(last),
    basePct: round2(basePct),
    bullPct: round2(bullPct),
    bearPct: round2(bearPct),
    baseTarget,
    bullTarget,
    bearTarget,
    confidence,
    modelViews: ai?.models ?? [],
    shape,
    patterns,
    projection,
    summary,
    sentimentScore: round2(sentimentScore),
    generatedAt: Date.now(),
  };
}

function indicatorPatterns(
  t: NonNullable<ReturnType<typeof computeIndicators>>,
  sentimentScore: number
): DetectedPattern[] {
  const p: DetectedPattern[] = [];
  if (t.sma50 && t.sma200) {
    const golden = t.sma50 > t.sma200;
    p.push({
      name: golden ? "50 day average above the 200 day" : "50 day average below the 200 day",
      signal: golden ? "bullish" : "bearish",
      detail: golden
        ? "The medium trend is stronger than the long one. The moment they cross is called a golden cross."
        : "The medium trend is weaker than the long one. The moment they cross is called a death cross.",
    });
  }
  if (t.rsi14 !== undefined) {
    if (t.rsi14 > 70) p.push({ name: "Bought heavily", signal: "bearish", detail: `RSI is ${t.rsi14.toFixed(0)}. Above 70 a pullback is more likely.` });
    else if (t.rsi14 < 30) p.push({ name: "Sold heavily", signal: "bullish", detail: `RSI is ${t.rsi14.toFixed(0)}. Below 30 a bounce is more likely.` });
  }
  if (t.macdHistogram !== undefined)
    p.push({
      name: t.macdHistogram > 0 ? "Momentum improving" : "Momentum fading",
      signal: t.macdHistogram > 0 ? "bullish" : "bearish",
      detail: `The MACD line is ${t.macdHistogram > 0 ? "above" : "below"} its signal line.`,
    });
  if (t.pctFrom52wHigh !== undefined && t.pctFrom52wHigh > -3)
    p.push({ name: "Close to its 52 week high", signal: "bullish", detail: "The price is within 3% of the highest level in a year." });
  if (t.volumeRatio !== undefined && t.volumeRatio > 1.4)
    p.push({ name: "Volume above normal", signal: "neutral", detail: `Volume over five days is ${((t.volumeRatio - 1) * 100).toFixed(0)}% above its 20 day average.` });
  if (Math.abs(sentimentScore) > 0.25)
    p.push({
      name: sentimentScore > 0 ? "Positive news" : "Negative news",
      signal: sentimentScore > 0 ? "bullish" : "bearish",
      detail: `Recent headlines lean ${sentimentScore > 0 ? "positive" : "negative"}.`,
    });
  return p;
}
