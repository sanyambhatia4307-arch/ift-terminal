import { handle } from "@/lib/api-route";
import { cached } from "@/lib/cache";
import { NIFTY50 } from "@/lib/data/nifty50";
import { mapPool } from "@/lib/pool";
import { nseUpcomingResults } from "@/lib/sources/nse";
import { yahooEarningsDates } from "@/lib/sources/yahoo";

export const dynamic = "force-dynamic";

export interface EarningsEntry {
  symbol: string;
  name: string;
  sector: string;
  start: string; // ISO
  /** Last day of the range, when an estimate has one */
  end?: string;
  /** The company has given the exchange this date. The rest are Yahoo's estimates. */
  confirmed: boolean;
}

const HOUR = 60 * 60 * 1000;
/** Fewer than this many estimates means that Yahoo was not answering, so the list is asked for again soon. */
const ENOUGH = 40;

export function GET() {
  return handle(() =>
    cached(
      "earnings-calendar:v2",
      (list) => (list.length >= ENOUGH ? 6 * HOUR : HOUR / 3),
      async () => {
        const [official, estimates] = await Promise.all([
          nseUpcomingResults().catch(() => null),
          mapPool(NIFTY50, 6, (c) => yahooEarningsDates(c.symbol).catch(() => null)),
        ]);
        const since = Date.now() - 24 * HOUR; // keep yesterday for context
        const entries = NIFTY50.flatMap((c, i): EarningsEntry[] => {
          const own = official?.get(c.symbol);
          const start = own ?? estimates[i]?.start;
          if (!start || start.getTime() < since) return [];
          const base = { symbol: c.symbol, name: c.name, sector: c.sector, start: start.toISOString() };
          return own ? [{ ...base, confirmed: true }] : [{ ...base, end: estimates[i]?.end?.toISOString(), confirmed: false }];
        });
        // Nothing from either source is a failure, not an empty season.
        if (!entries.length && !official && estimates.every((e) => !e)) throw new Error("No results dates from either source");
        return entries.sort((a, b) => a.start.localeCompare(b.start));
      }
    )
  );
}
