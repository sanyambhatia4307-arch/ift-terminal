import { fmtPrice } from "@/lib/format";
import type { Candle } from "@/types/market";

/**
 * Geometric chart-pattern detector.
 *
 * Extracts swing pivots, fits trendlines through the recent highs and lows,
 * and classifies the shape (triangles, wedges, channels, ranges, double
 * tops/bottoms). Returns the trendlines so the chart can draw them as helper
 * lines, plus a measured-move target and a plain expectation. A level that the
 * price has already passed is described as passed, not as something to wait for.
 */

/** A straight line over daily sessions, counted from the last one. */
export interface TrendLine {
  /** Sessions before the last one where the line begins */
  from: number;
  /** Its price on the last session */
  now: number;
  /** What each session adds */
  step: number;
}

export interface ChartShape {
  shape: string;
  signal: "bullish" | "bearish" | "neutral";
  confidence: "low" | "medium" | "high";
  description: string;
  expectation: string;
  resistance?: TrendLine;
  support?: TrendLine;
  targetPrice?: number; // measured-move objective on breakout
  breakoutLevel?: number; // the close that would confirm the shape, or end a channel
  breakoutDirection?: "up" | "down";
  /** The price is already beyond that level */
  passed: boolean;
}

interface Pivot {
  i: number;
  time: number;
  price: number;
}

function pivots(candles: Candle[], k: number, kind: "high" | "low"): Pivot[] {
  const out: Pivot[] = [];
  for (let i = k; i < candles.length - k; i++) {
    const v = kind === "high" ? candles[i].high : candles[i].low;
    let isPivot = true;
    for (let j = i - k; j <= i + k; j++) {
      if (j === i) continue;
      const w = kind === "high" ? candles[j].high : candles[j].low;
      if (kind === "high" ? w > v : w < v) {
        isPivot = false;
        break;
      }
    }
    if (isPivot) out.push({ i, time: candles[i].time, price: v });
  }
  return out;
}

/** Least-squares line over (index, price). */
function fit(points: Pivot[]): { slope: number; intercept: number } | null {
  if (points.length < 2) return null;
  const n = points.length;
  const sx = points.reduce((a, p) => a + p.i, 0);
  const sy = points.reduce((a, p) => a + p.price, 0);
  const sxx = points.reduce((a, p) => a + p.i * p.i, 0);
  const sxy = points.reduce((a, p) => a + p.i * p.price, 0);
  const denom = n * sxx - sx * sx;
  if (Math.abs(denom) < 1e-9) return null;
  const slope = (n * sxy - sx * sy) / denom;
  const intercept = (sy - slope * sx) / n;
  return { slope, intercept };
}

/** A dip between two tops, or a rise between two bottoms, counts from this share of the price. */
const DEPTH = 0.03;

/** Prices in the sentences carry the currency. Leave it out for an index. */
export function detectShape(candles: Candle[], currency?: string): ChartShape | null {
  if (candles.length < 60) return null;
  const win = Math.min(candles.length, 120);
  const seg = candles.slice(-win);
  const last = seg[seg.length - 1].close;
  const say = (n: number) => fmtPrice(n, currency);

  const ph = pivots(seg, 5, "high");
  const pl = pivots(seg, 5, "low");
  if (ph.length < 2 || pl.length < 2) return null;

  const rf = fit(ph);
  const sf = fit(pl);
  if (!rf || !sf) return null;

  // Slope as % of price per bar (normalised so thresholds are scale-free).
  const resSlope = (rf.slope / last) * 100;
  const supSlope = (sf.slope / last) * 100;
  const FLAT = 0.04; // %/bar

  const lineAt = (f: { slope: number; intercept: number }, i: number) => f.slope * i + f.intercept;
  const startI = Math.min(ph[0].i, pl[0].i);
  const endI = seg.length - 1;
  const top = lineAt(rf, endI);
  const floor = lineAt(sf, endI);

  // Pattern height for measured moves, and whether the lines close in on each other.
  const widthNow = top - floor;
  const widthStart = lineAt(rf, startI) - lineAt(sf, startI);
  const converging = Math.abs(widthNow) < Math.abs(widthStart) * 0.7;
  const height = Math.abs(widthStart);

  const resUp = resSlope > FLAT;
  const resDn = resSlope < -FLAT;
  const resFlat = !resUp && !resDn;
  const supUp = supSlope > FLAT;
  const supDn = supSlope < -FLAT;
  const supFlat = !supUp && !supDn;

  const beyond = (dir: "up" | "down", level: number) => (dir === "up" ? last > level : last < level);
  const side = (dir: "up" | "down") => (dir === "up" ? "above" : "below");

  /** What a close beyond the level would point to, or points to once the price is there. */
  const outlook = (dir: "up" | "down", level: number, target: number) =>
    !beyond(dir, level)
      ? `A close ${side(dir)} ${say(level)} would point towards ${say(target)}.`
      : beyond(dir, target)
        ? `The price has closed ${side(dir)} ${say(level)} and has already passed the ${say(target)} the shape points to.`
        : `The price has closed ${side(dir)} ${say(level)}, which points towards ${say(target)}.`;

  let shape: string;
  let signal: ChartShape["signal"];
  let expectation: string;
  let target: number | undefined;
  let level: number;
  let dir: "up" | "down";

  /** Triangles and wedges: a break to the expected side, or to the other one, which ends the shape. */
  const breaks = (words: string, expected: "up" | "down", goal: number) => {
    const other = expected === "up" ? "down" : "up";
    const edge = (d: "up" | "down") => (d === "up" ? top : floor);
    if (beyond(other, edge(other))) {
      dir = other;
      level = edge(other);
      signal = "neutral";
      expectation = `${words} But the price has closed ${side(other)} ${say(level)}, so the shape no longer holds.`;
      return;
    }
    dir = expected;
    level = edge(expected);
    target = goal;
    expectation = `${words} ${outlook(expected, level, goal)}`;
  };

  // Double tops and bottoms come first. The level to watch is the turn between
  // the two, and a shape that has already reached its target is no longer news.
  const twin = (kind: "top" | "bottom") => {
    const [a, b] = (kind === "top" ? ph : pl).slice(-2);
    if (Math.abs(a.price - b.price) / last >= 0.02 || b.i - a.i <= 8) return null;
    const between = seg.slice(a.i + 1, b.i);
    const neck = kind === "top" ? Math.min(...between.map((c) => c.low)) : Math.max(...between.map((c) => c.high));
    const goal = neck + (neck - a.price);
    const alive = kind === "top" ? last < a.price && last > goal : last > a.price && last < goal;
    return alive && Math.abs(a.price - neck) / a.price >= DEPTH ? { neck, goal } : null;
  };
  const doubleTop = twin("top");
  const doubleBottom = doubleTop ? null : twin("bottom");

  if (doubleTop) {
    shape = "Double top";
    signal = "bearish";
    dir = "down";
    level = doubleTop.neck;
    target = doubleTop.goal;
    expectation = `The price turned down twice near the same high. ${outlook(dir, level, target)}`;
  } else if (doubleBottom) {
    shape = "Double bottom";
    signal = "bullish";
    dir = "up";
    level = doubleBottom.neck;
    target = doubleBottom.goal;
    expectation = `The price turned up twice near the same low. ${outlook(dir, level, target)}`;
  } else if (widthNow <= 0) {
    // The two lines have already crossed, so there is nothing left between them.
    return null;
  } else if (converging && resDn && supUp) {
    shape = "Symmetrical triangle";
    signal = "neutral";
    const way = last > top ? "up" : last < floor ? "down" : supSlope + resSlope >= 0 ? "up" : "down";
    breaks("Highs are falling while lows are rising, so the range is tightening.", way, way === "up" ? top + height : floor - height);
  } else if (resFlat && supUp) {
    shape = "Ascending triangle";
    signal = "bullish";
    breaks("Highs are level while lows are rising.", "up", top + height);
  } else if (resDn && supFlat) {
    shape = "Descending triangle";
    signal = "bearish";
    breaks("Highs are falling while lows are level.", "down", floor - height);
  } else if (converging && resUp && supUp) {
    shape = "Rising wedge";
    signal = "bearish";
    breaks("Highs and lows are both rising but closing in on each other, which often ends in a fall.", "down", floor - height);
  } else if (converging && resDn && supDn) {
    shape = "Falling wedge";
    signal = "bullish";
    breaks("Highs and lows are both falling but closing in on each other, which often ends in a rise.", "up", top + height);
  } else if (resUp && supUp) {
    shape = "Rising channel";
    dir = "down";
    level = floor;
    const over = beyond(dir, level);
    signal = over ? "neutral" : "bullish";
    expectation = over
      ? `Highs and lows were both rising, but the price has closed below ${say(level)}, which breaks that trend.`
      : `Highs and lows are both rising. A close below ${say(level)} would break that trend.`;
  } else if (resDn && supDn) {
    shape = "Falling channel";
    dir = "up";
    level = top;
    const over = beyond(dir, level);
    signal = over ? "neutral" : "bearish";
    expectation = over
      ? `Highs and lows were both falling, but the price has closed above ${say(level)}, which breaks that trend.`
      : `Highs and lows are both falling. A close above ${say(level)} would break that trend.`;
  } else {
    // A range has two sides. The nearer one is the level to watch.
    shape = "Sideways range";
    signal = "neutral";
    dir = Math.abs(top - last) <= Math.abs(last - floor) ? "up" : "down";
    level = dir === "up" ? top : floor;
    expectation = beyond(dir, level)
      ? `The price was moving between ${say(floor)} and ${say(top)} and has now closed ${side(dir)} that range.`
      : `The price is moving between ${say(floor)} and ${say(top)}. A clear close beyond either one would end the range.`;
  }

  const touches = ph.length + pl.length;
  const confidence: ChartShape["confidence"] = touches >= 7 ? "high" : touches >= 5 ? "medium" : "low";

  const slopeWord = (s: number) => (s > FLAT ? "rising" : s < -FLAT ? "falling" : "level");
  const description = `Highs are ${slopeWord(resSlope)} and lows are ${slopeWord(supSlope)} over the last ${win} sessions, read from ${ph.length} high and ${pl.length} low turning points.`;
  const round2 = (n: number) => Math.round(n * 100) / 100;

  return {
    shape,
    signal,
    confidence,
    description,
    expectation: expectation!,
    resistance: { from: endI - startI, now: top, step: rf.slope },
    support: { from: endI - startI, now: floor, step: sf.slope },
    targetPrice: target !== undefined ? round2(target) : undefined,
    breakoutLevel: round2(level!),
    breakoutDirection: dir!,
    passed: beyond(dir!, level!),
  };
}
