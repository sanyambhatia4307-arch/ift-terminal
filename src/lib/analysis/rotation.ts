import { cached } from "@/lib/cache";
import { getChart } from "@/lib/market";
import { sectorIndexLabel } from "@/lib/names";

/**
 * Sector rotation from relative strength.
 *
 * Each NSE sector index is measured against the Nifty 50 over one, three and
 * six months, then placed in one of four phases (Leading, Weakening, Lagging,
 * Improving) by two things: how far it is ahead or behind over three months,
 * and whether the last month was better or worse than its monthly pace over
 * those three. Both are in percentage points, so a steady lead stays put.
 */

export type Quadrant = "Leading" | "Weakening" | "Lagging" | "Improving";

/** Where a sector stands on the rotation chart. */
export interface RotationPoint {
  /** Lead over the Nifty 50 across three months, in points */
  level: number;
  /** Lead in the last month less the average monthly lead across three */
  momentum: number;
}

export interface SectorRS {
  name: string;
  /** NSE index symbol, such as "NIFTY PHARMA" */
  symbol: string;
  ret1M?: number;
  ret3M?: number;
  ret6M?: number;
  rs1M?: number; // sector return less Nifty return
  rs3M?: number;
  rs6M?: number;
  rsLevel?: number;
  rsMomentum?: number;
  rsScore?: number; // blended rank score
  quadrant?: Quadrant;
  /** Four weeks ago to now, one point a week */
  trail?: RotationPoint[];
}

export interface RotationPayload {
  benchmark: { name: string; ret1M?: number; ret3M?: number; ret6M?: number };
  sectors: SectorRS[];
  generatedAt: number;
}

const BENCH = "NIFTY 50";
const SECTORS = [
  "NIFTY BANK",
  "NIFTY IT",
  "NIFTY AUTO",
  "NIFTY PHARMA",
  "NIFTY FMCG",
  "NIFTY METAL",
  "NIFTY REALTY",
  "NIFTY ENERGY",
  "NIFTY FIN SERVICE",
  "NIFTY PSU BANK",
  "NIFTY MEDIA",
  "NIFTY INFRA",
];

const MONTH = 21;
const QUARTER = 63;
const WEEK = 5;
const WEEKS = 4;

/** Return over `days` sessions, ending `back` sessions ago, in percent. */
function change(closes: number[], days: number, back = 0): number | undefined {
  const end = closes.length - 1 - back;
  const start = end - days;
  return start >= 0 && closes[start] > 0 ? (closes[end] / closes[start] - 1) * 100 : undefined;
}

const less = (a?: number, b?: number) => (a != null && b != null ? a - b : undefined);

function pointAt(sector: number[], bench: number[], back: number): RotationPoint | undefined {
  const level = less(change(sector, QUARTER, back), change(bench, QUARTER, back));
  const month = less(change(sector, MONTH, back), change(bench, MONTH, back));
  if (level == null || month == null) return undefined;
  return { level, momentum: month - level / (QUARTER / MONTH) };
}

function quadrantOf({ level, momentum }: RotationPoint): Quadrant {
  if (level >= 0) return momentum >= 0 ? "Leading" : "Weakening";
  return momentum >= 0 ? "Improving" : "Lagging";
}

/** Closing levels by calendar day in India. */
async function closesFor(symbol: string): Promise<Map<number, number> | null> {
  try {
    const chart = await getChart(symbol, "6mo", "1d");
    const closes = chart.candles.filter((c) => c.close > 0).map((c) => [Math.floor((c.time + 19_800) / 86_400), c.close] as const);
    return closes.length >= 30 ? new Map(closes) : null;
  } catch {
    return null;
  }
}

const returnsOf = (closes: number[]) => ({
  r1: change(closes, MONTH),
  r3: change(closes, QUARTER),
  r6: change(closes, closes.length - 1),
});

async function assemble(): Promise<RotationPayload> {
  const [bench, ...lines] = await Promise.all([BENCH, ...SECTORS].map(closesFor));
  const own = bench ? returnsOf([...bench.values()]) : { r1: undefined, r3: undefined, r6: undefined };

  const sectors = SECTORS.map((symbol, i): SectorRS => {
    const name = sectorIndexLabel(symbol);
    const line = lines[i];
    if (!line) return { name, symbol };
    // Both sides use the same days, so a day missing from one feed cannot shift the comparison.
    const days = bench ? [...bench.keys()].filter((d) => line.has(d)) : [...line.keys()];
    const closes = days.map((d) => line.get(d)!);
    const market = bench ? days.map((d) => bench.get(d)!) : null;
    const r = returnsOf(closes);
    const b = market ? returnsOf(market) : own;
    const rs1M = less(r.r1, b.r1);
    const rs3M = less(r.r3, b.r3);
    const rs6M = less(r.r6, b.r6);
    const trail = market
      ? Array.from({ length: WEEKS + 1 }, (_, k) => pointAt(closes, market, (WEEKS - k) * WEEK)).filter((p) => p !== undefined)
      : [];
    const now = market ? pointAt(closes, market, 0) : undefined;
    return {
      name,
      symbol,
      ret1M: round(r.r1),
      ret3M: round(r.r3),
      ret6M: round(r.r6),
      rs1M: round(rs1M),
      rs3M: round(rs3M),
      rs6M: round(rs6M),
      rsLevel: round(now?.level),
      rsMomentum: round(now?.momentum),
      rsScore: rs1M != null && rs3M != null && rs6M != null ? round(rs3M * 0.5 + rs1M * 0.3 + rs6M * 0.2) : undefined,
      quadrant: now ? quadrantOf(now) : undefined,
      trail: trail.map((p) => ({ level: round(p.level)!, momentum: round(p.momentum)! })),
    };
  });

  sectors.sort((a, c) => (c.rsScore ?? -999) - (a.rsScore ?? -999));

  return {
    benchmark: { name: "Nifty 50", ret1M: round(own.r1), ret3M: round(own.r3), ret6M: round(own.r6) },
    sectors,
    generatedAt: Date.now(),
  };
}

const round = (n?: number) => (n == null ? undefined : Math.round(n * 10) / 10);

export function getRotation(): Promise<RotationPayload> {
  return cached("rotation:v3", 15 * 60 * 1000, assemble);
}
