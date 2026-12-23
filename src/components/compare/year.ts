import type { Stock } from "@/components/compare/use-compare";
import { changeWords } from "@/components/ui/change";
import { fmtDate } from "@/lib/format";

interface YearLine {
  symbol: string;
  name: string;
  short: string;
  colour: string;
  /** One value per day in `days`, null before the stock has a price */
  values: Array<number | null>;
  /** Change from its first price to its last, in percent */
  change: number;
  /** Set when the prices start well after everyone else's */
  since?: number;
}

export interface Year {
  /** Time of each trading day, oldest first */
  days: number[];
  lines: YearLine[];
}

/** Indian calendar day, so candles stamped at different hours still line up. */
const dayOf = (t: number) => Math.floor((t + 19_800) / 86_400);
const LATE = 10;

/** Every stock at 100 on its first price, all on one row of dates. */
export function yearOf(stocks: Stock[]): Year {
  const seen = new Map<number, number>();
  const usable = stocks.filter((s) => (s.chart.data?.candles.length ?? 0) > 1);
  for (const s of usable) for (const c of s.chart.data!.candles) if (!seen.has(dayOf(c.time))) seen.set(dayOf(c.time), c.time);
  const keys = [...seen.keys()].sort((a, b) => a - b);

  const lines = usable.map((s) => {
    const candles = s.chart.data!.candles;
    const base = candles[0].close;
    const close = new Map(candles.map((c) => [dayOf(c.time), c.close]));
    let now: number | null = null;
    const values = keys.map((k) => {
      const v = close.get(k);
      if (v !== undefined) now = (v / base) * 100;
      return now;
    });
    const start = keys.indexOf(dayOf(candles[0].time));
    return {
      symbol: s.symbol,
      name: s.name,
      short: s.short,
      colour: s.colour,
      values,
      change: (candles[candles.length - 1].close / base - 1) * 100,
      since: start > LATE ? candles[0].time : undefined,
    };
  });
  return { days: keys.map((k) => seen.get(k)!), lines };
}

const by = (l: YearLine) => changeWords(l.change, 1);

/** Who did best over the year, in words. */
export function yearSentence(lines: YearLine[]): string {
  const full = lines.filter((l) => !l.since).sort((a, b) => b.change - a.change);
  const late = lines.filter((l) => l.since);
  const out: string[] = [];
  const best = full[0];
  const last = full[full.length - 1];
  if (full.length === 1) {
    out.push(`${best.name} is ${by(best)} over the last year.`);
  } else if (full.length === 2) {
    out.push(`${best.name} did better over the last year. It is ${by(best)}, while ${last.name} is ${by(last)}.`);
  } else if (full.length) {
    out.push(
      best.change < 0
        ? `All ${full.length} fell over the last year. ${best.name} held up best, ${by(best)}, and ${last.name} fell the most, ${by(last)}.`
        : `${best.name} did best over the last year, ${by(best)}. ${last.name} did worst, ${by(last)}.`
    );
  }
  for (const l of late) out.push(`${l.name} has prices only since ${fmtDate(l.since!)} and is ${by(l)} from there.`);
  return out.join(" ");
}
