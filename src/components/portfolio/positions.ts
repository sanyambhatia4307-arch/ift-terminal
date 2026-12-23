import { fmtInr, fmtInrCompact } from "@/lib/format";
import { companyName } from "@/lib/names";
import type { Holding } from "@/stores/portfolio";
import type { StockQuote } from "@/types/market";
import type { LiveQuotes } from "./live";

/** Whole rupees, paise for small sums, crore for large ones. */
export function rupees(n: number): string {
  const abs = Math.abs(n);
  return abs >= 1e7 ? fmtInrCompact(n) : fmtInr(n, abs < 1000 ? 2 : 0);
}

export const signedRupees = (n: number) => `${n > 0 ? "+" : ""}${rupees(n)}`;

export const shares = (n: number) => `${n.toLocaleString("en-IN")} ${n === 1 ? "share" : "shares"}`;

export const listWords = (names: string[]) =>
  names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;

export interface Position extends Holding {
  name: string;
  quote?: StockQuote;
  invested: number;
  /** Market value, or the amount paid when there is no price */
  value: number;
  /** Profit figures are left out when there is no price */
  profit?: number;
  day?: number;
}

/** Holdings with their live figures, largest first. */
export function positionsOf(holdings: Holding[], live: LiveQuotes): Position[] {
  return holdings
    .map((h) => {
      const quote = live.of(h.symbol);
      const invested = h.qty * h.avgPrice;
      const value = quote ? h.qty * quote.last : invested;
      return {
        ...h,
        name: companyName(h.symbol, quote?.name),
        quote,
        invested,
        value,
        profit: quote && value - invested,
        day: quote && h.qty * quote.change,
      };
    })
    .sort((a, b) => b.value - a.value);
}

export interface Totals {
  invested: number;
  value: number;
  priced: number;
  profit: number;
  profitPct?: number;
  day: number;
  dayPct?: number;
}

/** Percentages compare like with like: only holdings that have a price. */
export function totalsOf(rows: Position[]): Totals {
  const sum = (list: Position[], f: (p: Position) => number) => list.reduce((a, p) => a + f(p), 0);
  const priced = rows.filter((p) => p.quote);
  const paid = sum(priced, (p) => p.invested);
  const profit = sum(priced, (p) => p.profit ?? 0);
  const day = sum(priced, (p) => p.day ?? 0);
  const before = sum(priced, (p) => p.value) - day;
  return {
    invested: sum(rows, (p) => p.invested),
    value: sum(rows, (p) => p.value),
    priced: priced.length,
    profit,
    profitPct: paid > 0 ? (profit / paid) * 100 : undefined,
    day,
    dayPct: before > 0 ? (day / before) * 100 : undefined,
  };
}
