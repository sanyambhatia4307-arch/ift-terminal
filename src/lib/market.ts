import { cached, firstOf } from "@/lib/cache";
import { INDEX_YAHOO, isIndex } from "@/lib/data/index-symbols";
import { findKnown } from "@/lib/data/known";
import { NIFTY50 } from "@/lib/data/nifty50";
import { mapPool } from "@/lib/pool";
import { aggregatedNews } from "@/lib/sources/news";
import {
  nseAllIndices,
  nseIndexConstituents,
  nseIndexHistory,
  nseMarketStatus,
  nseOptionChain,
  nseShareholding,
} from "@/lib/sources/nse";
import { figuresFromStatements } from "@/lib/sources/statements";
import {
  dayOf,
  yahooChart,
  yahooEstimates,
  yahooFinancials,
  yahooFundamentals,
  yahooQuoteLite,
  yahooQuotes,
  yahooSearch,
} from "@/lib/sources/yahoo";
import type {
  Candle,
  ChartResult,
  EstimatesData,
  FinancialsData,
  FundamentalsData,
  IndexQuote,
  MarketStatusInfo,
  MoversResult,
  NewsItem,
  OptionChainData,
  SearchResult,
  ShareholdingData,
  StockQuote,
} from "@/types/market";

/** Indices at the top of the lists on Today. */
const HEADLINE_INDICES = [
  "NIFTY 50",
  "NIFTY BANK",
  "NIFTY NEXT 50",
  "NIFTY MIDCAP 100",
  "NIFTY SMLCAP 100",
  "NIFTY IT",
  "NIFTY FIN SERVICE",
  "INDIA VIX",
];

const SECTOR_INDICES = [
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
  "NIFTY PVT BANK",
];

export interface IndicesPayload {
  source: "nse" | "yahoo";
  asOf: number;
  headline: IndexQuote[];
  sectors: IndexQuote[];
  all: IndexQuote[];
}

async function indicesFromNse(): Promise<IndicesPayload> {
  const all = await nseAllIndices();
  const by = new Map(all.map((i) => [i.symbol, i]));
  const headline = HEADLINE_INDICES.map((s) => by.get(s)).filter(
    (i): i is IndexQuote => !!i
  );
  const sectors = SECTOR_INDICES.map((s) => by.get(s)).filter(
    (i): i is IndexQuote => !!i
  );
  return { source: "nse", asOf: Date.now(), headline, sectors, all };
}

/** Without the exchange there are no valuation figures and no smaller indices, but every index we show elsewhere is here. */
async function indicesFromYahoo(): Promise<IndicesPayload> {
  const wanted = [...new Set([...HEADLINE_INDICES, "SENSEX", ...SECTOR_INDICES, ...Object.keys(INDEX_YAHOO)])].filter(
    (s) => s !== "NIFTY MIDCAP SELECT"
  );
  const all: IndexQuote[] = (await yahooQuotes(wanted)).map((q) => ({
    symbol: q.symbol,
    name: q.symbol,
    last: q.last,
    change: q.change,
    changePercent: q.changePercent,
    previousClose: q.previousClose,
    high: q.high,
    low: q.low,
    yearHigh: q.yearHigh,
    yearLow: q.yearLow,
  }));
  if (!all.some((i) => i.symbol === "NIFTY 50")) throw new Error("Yahoo indices empty");
  const pick = (list: string[]) => list.map((s) => all.find((i) => i.symbol === s)).filter((i): i is IndexQuote => !!i);
  return { source: "yahoo", asOf: Date.now(), headline: pick(HEADLINE_INDICES), sectors: pick(SECTOR_INDICES), all };
}

export function getIndices(): Promise<IndicesPayload> {
  return cached("indices", 30_000, () =>
    firstOf([indicesFromNse, indicesFromYahoo])
  );
}

export function getMarketStatus(): Promise<MarketStatusInfo> {
  return cached("market-status", 60_000, () =>
    firstOf([
      nseMarketStatus,
      async () => {
        // Fallback: the clock (Mon to Fri 09:15 to 15:30 IST), and a trade today, which a holiday does not have.
        const nifty = await getQuote("NIFTY 50").catch(() => null);
        const traded = !nifty?.asOf || dayOf(nifty.asOf) === dayOf(Date.now() / 1000);
        const ist = new Date(
          new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" })
        );
        const mins = ist.getHours() * 60 + ist.getMinutes();
        const isWeekday = ist.getDay() >= 1 && ist.getDay() <= 5;
        const isOpen = isWeekday && mins >= 555 && mins <= 930 && traded;
        return {
          market: "Capital Market",
          status: isOpen ? "Open" : "Closed",
          message: isOpen ? "Normal market is open (inferred)" : "Market closed (inferred)",
          isOpen,
        } satisfies MarketStatusInfo;
      },
    ])
  );
}

async function moversFromNse(): Promise<MoversResult> {
  const { stocks, advances, declines, unchanged } = await nseIndexConstituents(
    "NIFTY 50"
  );
  const sorted = [...stocks].sort((a, b) => b.changePercent - a.changePercent);
  return {
    index: "NIFTY 50",
    source: "nse",
    gainers: sorted.slice(0, 8),
    losers: sorted.slice(-8).reverse(),
    advances,
    declines,
    unchanged,
  };
}

async function moversFromYahoo(): Promise<MoversResult> {
  const quotes = await yahooQuotes(NIFTY50.map((c) => c.symbol));
  const movers = quotes.map((q) => ({
    symbol: q.symbol,
    name: NIFTY50.find((c) => c.symbol === q.symbol)?.name ?? q.name,
    last: q.last,
    change: q.change,
    changePercent: q.changePercent,
    volume: q.volume,
  }));
  const sorted = movers.sort((a, b) => b.changePercent - a.changePercent);
  return {
    index: "NIFTY 50",
    source: "yahoo",
    gainers: sorted.slice(0, 8),
    losers: sorted.slice(-8).reverse(),
    advances: sorted.filter((m) => m.changePercent > 0).length,
    declines: sorted.filter((m) => m.changePercent < 0).length,
    unchanged: sorted.filter((m) => m.changePercent === 0).length,
  };
}

export function getMovers(): Promise<MoversResult> {
  return cached("movers:NIFTY 50", 60_000, () =>
    firstOf([moversFromNse, moversFromYahoo])
  );
}

const HISTORY_DAYS: Record<string, number> = { "1mo": 31, "3mo": 92, "6mo": 184, "1y": 366 };

/** Daily levels from the exchange, which files them under the full name of the index. */
async function fromExchange(index: string, days: number): Promise<Candle[]> {
  const name = (await getIndices().catch(() => null))?.all.find((i) => i.symbol === index)?.name ?? index;
  return nseIndexHistory(name, days).catch(() => []);
}

/** The last two weeks from the exchange. A slow or failed call counts as nothing to add, for an hour. */
function recentDays(index: string): Promise<Candle[]> {
  return cached(`recent-days:${index}`, 60 * 60 * 1000, async () => {
    return Promise.race([
      fromExchange(index, 18),
      new Promise<Candle[]>((done) => setTimeout(() => done([]), 5_000)),
    ]);
  });
}

/** Yahoo at times loses a day for every index at once. A recent weekday without a candle is looked up at the exchange. */
async function fillMissingDays(index: string, candles: Candle[]): Promise<Candle[]> {
  const recent = candles.slice(-9);
  const have = new Set(recent.map((c) => dayOf(c.time)));
  const missing = new Set<number>();
  for (let d = dayOf(recent[0].time); d < dayOf(recent[recent.length - 1].time); d++) {
    const weekday = (d + 4) % 7; // day 0 was a Thursday
    if (weekday > 0 && weekday < 6 && !have.has(d)) missing.add(d);
  }
  if (!missing.size) return candles;
  const found = (await recentDays(index)).filter((c) => missing.has(dayOf(c.time)));
  return found.length ? [...candles, ...found].sort((a, b) => a.time - b.time) : candles;
}

export function getChart(
  symbol: string,
  range: string,
  interval: string
): Promise<ChartResult> {
  return cached(`chart:${symbol}:${range}:${interval}`, 60_000, async () => {
    const chart = await yahooChart(symbol, range, interval);
    const days = HISTORY_DAYS[range];
    if (interval !== "1d" || !days || !/^(NIFTY |INDIA VIX$)/.test(symbol)) return chart;
    if (chart.candles.length >= 10) return { ...chart, candles: await fillMissingDays(symbol, chart.candles) };
    // Yahoo keeps no history for this index (Nifty Media, at the time of writing), so the exchange fills it in.
    const past = await fromExchange(symbol, days);
    const end = past[past.length - 1]?.time ?? 0;
    return { ...chart, candles: [...past, ...chart.candles.filter((c) => c.time - end > 43_200)] };
  });
}

/** Yahoo's 52 week range of an index leaves days out. The exchange has the right one for its own indices. */
async function withRange(quotes: StockQuote[]): Promise<StockQuote[]> {
  if (!quotes.some((q) => isIndex(q.symbol))) return quotes;
  const all = (await getIndices().catch(() => null))?.all ?? [];
  return quotes.map((q) => {
    const yahoo = INDEX_YAHOO[q.symbol];
    const own = yahoo ? all.find((i) => INDEX_YAHOO[i.symbol] === yahoo) : undefined;
    return own?.yearHigh && own.yearLow ? { ...q, yearHigh: own.yearHigh, yearLow: own.yearLow } : q;
  });
}

export function getQuote(symbol: string): Promise<StockQuote> {
  return cached(`quote:${symbol}`, 20_000, async () => (await withRange([await yahooQuoteLite(symbol)]))[0]);
}

export function getQuotes(symbols: string[]): Promise<StockQuote[]> {
  const key = `quotes:${[...symbols].sort().join(",")}`;
  return cached(key, 30_000, async () => withRange(await yahooQuotes(symbols)));
}

const SIX_HOURS = 6 * 60 * 60 * 1000;
const lastFull = new Map<string, FundamentalsData>();

/**
 * Yahoo's own summary first. When it refuses, the last one we had, and without
 * that the same figures worked out from the statements, tried again after 20 minutes.
 */
export function getFundamentals(symbol: string): Promise<FundamentalsData> {
  return cached(
    `fundamentals:v3:${symbol}`,
    (f) => (f.partial ? 20 * 60 * 1000 : SIX_HOURS),
    async () => {
      try {
        const full = await yahooFundamentals(symbol);
        lastFull.set(symbol, full);
        return full;
      } catch (err) {
        const known = lastFull.get(symbol) ?? (await figuresFromStatements(symbol).catch(() => null));
        if (!known) throw err;
        return { ...known, partial: true };
      }
    }
  );
}

/** Market value per symbol, in rupees. The quote feed does not carry it. */
export function getMarketCaps(symbols: string[]): Promise<Record<string, number>> {
  const enough = (caps: Record<string, number>) => Object.keys(caps).length > symbols.length * 0.9;
  return cached(`caps:v3:${[...symbols].sort().join(",")}`, (c) => (enough(c) ? SIX_HOURS : 5 * 60 * 1000), async () => {
    const caps = await mapPool(symbols, 8, (s) =>
      getFundamentals(s)
        .then((f) => f.marketCap)
        .catch(() => undefined)
    );
    return Object.fromEntries(symbols.flatMap((s, i) => (caps[i] ? [[s, caps[i]]] : [])));
  });
}

export function getFinancials(symbol: string): Promise<FinancialsData> {
  // The quarters come with a call of their own, so without them the rest is kept for a short time only.
  return cached(`financials:v2:${symbol}`, (f) => (f.quarters.length ? 24 * 60 : 30) * 60 * 1000, () => yahooFinancials(symbol));
}

export function getEstimates(symbol: string): Promise<EstimatesData> {
  return cached(`estimates:${symbol}`, SIX_HOURS, () =>
    yahooEstimates(symbol)
  );
}

export function getOptionChain(symbol: string): Promise<OptionChainData> {
  return cached(`options:${symbol}`, 60_000, () => nseOptionChain(symbol));
}

export function getShareholding(symbol: string): Promise<ShareholdingData> {
  return cached(`shareholding:${symbol}`, 12 * 60 * 60 * 1000, () =>
    nseShareholding(symbol)
  );
}

export function getNews(query?: string): Promise<NewsItem[]> {
  return cached(`news:v3:${query ?? "_market"}`, 5 * 60 * 1000, () =>
    aggregatedNews(query)
  );
}

export function searchSymbols(q: string): Promise<SearchResult[]> {
  const asked = q.toLowerCase();
  return cached(`search:v2:${asked}`, 10 * 60 * 1000, async () => {
    const own = findKnown(asked);
    // Yahoo reads a short text as a foreign ticker ("lt" gives Lithuanian names), so our own companies lead.
    const more = await yahooSearch(q).catch((err) => {
      if (own.length) return [];
      throw err;
    });
    const seen = new Set(own.map((r) => r.symbol));
    return [...own, ...more.filter((r) => !seen.has(r.symbol))].slice(0, 12);
  });
}
