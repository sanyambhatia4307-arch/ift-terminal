import { cached } from "@/lib/cache";
import { INDEX_YAHOO } from "@/lib/data/index-symbols";
import YahooFinance from "yahoo-finance2";
import type {
  Candle,
  ChartResult,
  EstimatePeriod,
  EstimatesData,
  FinancialsData,
  FinancialQuarter,
  FinancialYear,
  FundamentalsData,
  SearchResult,
  StockQuote,
} from "@/types/market";

const yf = new YahooFinance({ suppressNotices: ["yahooSurvey"] });

const PAUSE_FIRST = 60_000;
const PAUSE_MOST = 30 * 60_000;
let pausedUntil = 0;
let pause = PAUSE_FIRST;

/**
 * Company summaries need a token that Yahoo hands out sparingly, above all to
 * servers. Once it refuses, asking again only makes the wait longer, so every
 * caller pauses, for a minute at first and for up to half an hour.
 */
async function withToken<T>(ask: () => Promise<T>): Promise<T> {
  if (Date.now() < pausedUntil) throw new Error("Yahoo is limiting company figures for now");
  try {
    const answer = await ask();
    pause = PAUSE_FIRST;
    return answer;
  } catch (err) {
    const refused = err instanceof Error && /crumb|too many requests|set-cookie/i.test(err.message);
    if (refused && Date.now() >= pausedUntil) {
      pausedUntil = Date.now() + pause;
      pause = Math.min(pause * 2, PAUSE_MOST);
    }
    throw err;
  }
}

const UA = { "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)" };

/** Map an app symbol (NSE code like RELIANCE, or index key) to a Yahoo symbol. */
export function toYahooSymbol(symbol: string): string {
  const s = symbol.toUpperCase();
  // Already-Yahoo forms: indices (^), suffixed (.NS/.BO), futures (=F),
  // FX (=X) and crypto pairs (-USD) pass through untouched.
  if (s.startsWith("^") || s.includes(".") || s.includes("=") || s.endsWith("-USD")) return s;
  return INDEX_YAHOO[s] ?? `${s}.NS`;
}

interface YChart {
  chart: {
    result: Array<{
      meta: {
        currency: string;
        symbol: string;
        regularMarketPrice: number;
        chartPreviousClose?: number;
        previousClose?: number;
        /** Today's change in percent, and in points */
        regularMarketChangePercent?: number;
        fulldayChange?: number;
        regularMarketTime?: number;
        gmtoffset?: number;
        longName?: string;
        shortName?: string;
        exchangeName?: string;
        fullExchangeName?: string;
        fiftyTwoWeekHigh?: number;
        fiftyTwoWeekLow?: number;
        regularMarketDayHigh?: number;
        regularMarketDayLow?: number;
        regularMarketVolume?: number;
      };
      timestamp?: number[];
      events?: {
        dividends?: Record<string, { amount: number; date: number }>;
        splits?: Record<string, { numerator: number; denominator: number; date: number }>;
      };
      indicators: {
        quote: Array<{
          open: (number | null)[];
          high: (number | null)[];
          low: (number | null)[];
          close: (number | null)[];
          volume: (number | null)[];
        }>;
      };
    }>;
    error: unknown;
  };
}

export async function fetchChart(
  symbol: string,
  range: string,
  interval: string,
  events = false
): Promise<YChart["chart"]["result"][0]> {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
    symbol
  )}?range=${range}&interval=${interval}&includePrePost=false${events ? "&events=div,split" : ""}`;
  const res = await fetch(url, {
    headers: UA,
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Yahoo chart ${symbol} -> ${res.status}`);
  const json = (await res.json()) as YChart;
  const result = json.chart?.result?.[0];
  if (!result) throw new Error(`Yahoo chart ${symbol} -> empty result`);
  return result;
}

/** The latest session in five minute bars. Quotes and charts both use it, so it is asked for once. */
const latestSession = (ySym: string) => cached(`session:${ySym}`, 20_000, () => fetchChart(ySym, "1d", "5m"), 1);

const INDIA = 19_800; // seconds ahead of UTC
/** The calendar day in India, as a count of days. */
export const dayOf = (time: number) => Math.floor((time + INDIA) / 86_400);

type ChartMeta = YChart["chart"]["result"][0]["meta"];
type Splits = NonNullable<YChart["chart"]["result"][0]["events"]>["splits"];

/** How many shares one share has become through splits after a day, counted in days since 1970. */
export function splitFactor(splits: Splits, after = 0): number {
  return Object.values(splits ?? {})
    .filter((x) => x.date / 86_400 > after && x.numerator > 0 && x.denominator > 0)
    .reduce((n, x) => (n * x.numerator) / x.denominator, 1);
}

/**
 * The close before the latest session. When Yahoo has lost a day it still gives
 * the right change but an older close (on 23 Dec 2026 every Indian index was
 * measured from the 18th), so the two are checked against each other.
 */
function previousCloseOf(m: ChartMeta): number | undefined {
  const given = m.chartPreviousClose ?? m.previousClose;
  if (m.regularMarketChangePercent === undefined) return given;
  const implied = m.regularMarketPrice / (1 + m.regularMarketChangePercent / 100);
  const fits = (n: number | undefined): n is number => !!n && Math.abs(n / implied - 1) < 0.0005;
  if (fits(given)) return given;
  const byPoints = m.fulldayChange === undefined ? undefined : m.regularMarketPrice - m.fulldayChange;
  return fits(byPoints) ? byPoints : implied;
}

/**
 * Overnight Yahoo empties the daily candle of the latest session, although its
 * own price is right. The candle is then put together from that session's bars.
 */
async function latestCandle(ySym: string, meta: ChartMeta, before?: Candle): Promise<Candle | undefined> {
  const day = dayOf(meta.regularMarketTime ?? 0);
  if (meta.gmtoffset !== INDIA || !before || dayOf(before.time) >= day) return undefined;
  const session = await latestSession(ySym).catch(() => null);
  const open = session?.indicators.quote[0].open ?? [];
  const first = open.findIndex((v) => v != null);
  const time = session?.timestamp?.[first];
  if (!session || time === undefined || dayOf(time) !== day) return undefined;
  const { regularMarketPrice: close, regularMarketDayHigh: high = close, regularMarketDayLow: low = close } = session.meta;
  return { time, open: open[first]!, high, low, close, volume: session.meta.regularMarketVolume };
}

export async function yahooChart(
  symbol: string,
  range = "1y",
  interval = "1d"
): Promise<ChartResult> {
  const ySym = toYahooSymbol(symbol);
  const result = range === "1d" && interval === "5m" ? await latestSession(ySym) : await fetchChart(ySym, range, interval);
  const ts = result.timestamp ?? [];
  const q = result.indicators.quote[0];
  const candles: Candle[] = ts
    .map((time, i) => ({
      time,
      open: q.open[i],
      high: q.high[i],
      low: q.low[i],
      close: q.close[i],
      volume: q.volume[i] ?? undefined,
    }))
    .filter(
      (c): c is NonNullable<typeof c> & { open: number; high: number; low: number; close: number } =>
        c.open != null && c.high != null && c.low != null && c.close != null
    );
  const latest = interval === "1d" ? await latestCandle(ySym, result.meta, candles[candles.length - 1]) : undefined;
  if (latest) candles.push(latest);
  return {
    symbol,
    currency: result.meta.currency,
    range,
    interval,
    previousClose:
      range === "1d" ? previousCloseOf(result.meta) : result.meta.chartPreviousClose ?? result.meta.previousClose,
    candles,
  };
}

/** Quote built from the chart meta, which works without a crumb. */
export async function yahooQuoteLite(symbol: string): Promise<StockQuote> {
  const { meta: m } = await latestSession(toYahooSymbol(symbol));
  const prev = previousCloseOf(m) ?? m.regularMarketPrice;
  return {
    symbol,
    name: m.longName ?? m.shortName ?? symbol,
    exchange: m.fullExchangeName ?? m.exchangeName,
    currency: m.currency,
    last: m.regularMarketPrice,
    change: m.regularMarketPrice - prev,
    changePercent: prev ? ((m.regularMarketPrice - prev) / prev) * 100 : 0,
    previousClose: prev,
    high: m.regularMarketDayHigh,
    low: m.regularMarketDayLow,
    volume: m.regularMarketVolume,
    yearHigh: m.fiftyTwoWeekHigh,
    yearLow: m.fiftyTwoWeekLow,
    asOf: m.regularMarketTime,
  };
}

export async function yahooQuotes(symbols: string[]): Promise<StockQuote[]> {
  const settled = await Promise.allSettled(symbols.map((s) => yahooQuoteLite(s)));
  if (symbols.length > 1 && settled.every((r) => r.status === "rejected")) throw new Error("No prices from Yahoo");
  return settled
    .filter((r): r is PromiseFulfilledResult<StockQuote> => r.status === "fulfilled")
    .map((r) => r.value);
}

export async function yahooSearch(q: string): Promise<SearchResult[]> {
  const url = `https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(
    q
  )}&quotesCount=25&newsCount=0`;
  const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(8_000) });
  if (!res.ok) throw new Error(`Yahoo search -> ${res.status}`);
  const json = (await res.json()) as {
    quotes: Array<{
      symbol: string;
      shortname?: string;
      longname?: string;
      exchange: string;
      quoteType: string;
      exchDisp?: string;
    }>;
  };
  // Shares and exchange traded funds listed in India. Codes that start with 0P are mutual funds without a price here.
  const listed = json.quotes.filter(
    (r) => /^(?!0P).+\.(NS|BO)$/.test(r.symbol) && (r.quoteType === "EQUITY" || r.quoteType === "ETF")
  );
  const onNse = new Set(listed.filter((r) => r.symbol.endsWith(".NS")).map((r) => r.symbol.slice(0, -3)));
  return listed
    .filter((r) => r.symbol.endsWith(".NS") || !onNse.has(r.symbol.slice(0, -3)))
    .map((r) => ({
      // The app uses the bare NSE symbol. A share listed only in Mumbai keeps its ending.
      symbol: r.symbol.replace(/\.NS$/, ""),
      name: r.longname ?? r.shortname ?? r.symbol,
      exchange: r.symbol.endsWith(".NS") ? "NSE" : "BSE",
    }));
}

export interface EpsSurprise {
  quarter: string;
  epsActual?: number;
  epsEstimate?: number;
  surprisePercent?: number;
}

/** Last four quarters of EPS actual vs street estimate. */
export async function yahooEarningsHistory(symbol: string): Promise<EpsSurprise[]> {
  const ySym = toYahooSymbol(symbol);
  const r = await withToken(() => yf.quoteSummary(ySym, { modules: ["earningsHistory"] }));
  return (r.earningsHistory?.history ?? []).map((h) => ({
    quarter: h.quarter ? new Date(h.quarter).toISOString().slice(0, 10) : "n/a",
    epsActual: h.epsActual ?? undefined,
    epsEstimate: h.epsEstimate ?? undefined,
    surprisePercent: h.surprisePercent != null ? h.surprisePercent * 100 : undefined,
  }));
}

/** When Yahoo expects the next results. Nearly always its own estimate, even when it gives one day. */
export async function yahooEarningsDates(
  symbol: string
): Promise<{ start?: Date; end?: Date } | null> {
  const ySym = toYahooSymbol(symbol);
  const r = await withToken(() => yf.quoteSummary(ySym, { modules: ["calendarEvents"] }));
  const dates = r.calendarEvents?.earnings?.earningsDate;
  if (!dates || dates.length === 0) return null;
  return { start: dates[0], end: dates[dates.length - 1] };
}

/**
 * Multi-year financial statements via fundamentalsTimeSeries (the legacy
 * *History submodules return almost nothing for NSE names since late 2024).
 * Derives ROCE, EBIT margin, FCF and cash conversion the framework needs.
 */
export async function yahooFinancials(symbol: string): Promise<FinancialsData> {
  const ySym = toYahooSymbol(symbol);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const statements = (type: "annual" | "quarterly", module: string, back: number): Promise<Array<Record<string, any>>> => {
    const since = new Date();
    since.setFullYear(since.getFullYear() - back);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return yf.fundamentalsTimeSeries(ySym, { period1: since.toISOString().slice(0, 10), type, module } as any, {
      validateResult: false,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } as any) as any;
  };
  const [rows, recent] = await Promise.all([
    statements("annual", "all", 6),
    // Yahoo's own chart of quarters mixes group and company-only figures, so these come from the statements.
    statements("quarterly", "financials", 2).catch(() => []),
  ]);

  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : undefined);
  // The feed stopped sending totalRevenue for NSE names; operatingRevenue is the same line.
  const revenueOf = (r: Record<string, unknown>) => num(r.totalRevenue) ?? num(r.operatingRevenue);
  const pctOf = (a?: number, b?: number) => (a != null && b != null && b !== 0 ? (a / b) * 100 : undefined);

  const years: FinancialYear[] = (rows ?? [])
    .filter((r) => revenueOf(r) != null && r.date)
    .map((r) => {
      const date = new Date(r.date).toISOString().slice(0, 10);
      const y = new Date(r.date).getUTCFullYear();
      const revenue = revenueOf(r);
      const ebit = num(r.EBIT) ?? num(r.operatingIncome);
      const netIncome = num(r.netIncome) ?? num(r.netIncomeCommonStockholders);
      const totalAssets = num(r.totalAssets);
      const currentLiabilities = num(r.currentLiabilities);
      const fcf = num(r.freeCashFlow) ?? (num(r.operatingCashFlow) != null && num(r.capitalExpenditure) != null
        ? (num(r.operatingCashFlow) as number) + (num(r.capitalExpenditure) as number) // capex is negative
        : undefined);
      const capEmployed =
        totalAssets != null && currentLiabilities != null ? totalAssets - currentLiabilities : undefined;
      return {
        fy: `FY${String(y).slice(2)}`,
        date,
        revenue,
        ebit,
        netIncome,
        grossProfit: num(r.grossProfit),
        totalAssets,
        currentLiabilities,
        equity: num(r.stockholdersEquity) ?? num(r.commonStockEquity),
        totalDebt: num(r.totalDebt),
        operatingCashFlow: num(r.operatingCashFlow),
        capex: num(r.capitalExpenditure),
        fcf,
        roce: pctOf(ebit, capEmployed),
        netMargin: pctOf(netIncome, revenue),
        ebitMargin: pctOf(ebit, revenue),
        // Against a loss the ratio has no meaning, and two minus signs would read as a good year.
        cashConversion: netIncome != null && netIncome > 0 ? pctOf(fcf, netIncome) : undefined,
      } satisfies FinancialYear;
    })
    .sort((a, b) => a.date.localeCompare(b.date));

  const quarters: FinancialQuarter[] = (recent ?? [])
    .map((r) => ({
      date: r.date ? new Date(r.date).toISOString().slice(0, 10) : "",
      revenue: revenueOf(r),
      netIncome: num(r.netIncome) ?? num(r.netIncomeCommonStockholders),
    }))
    .filter((q) => q.date && (q.revenue != null || q.netIncome != null))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-5);

  /** Growth a year between the first and the last year on file. From or to a loss there is no such rate. */
  const growthOf = (pick: (y: FinancialYear) => number | undefined) => {
    const known = years.filter((y) => pick(y) != null);
    const [from, to] = [known[0], known[known.length - 1]];
    const span = from ? (Date.parse(to.date) - Date.parse(from.date)) / 31_557_600_000 : 0;
    const [a, b] = [from && pick(from), to && pick(to)];
    if (span < 0.9 || !a || !b || a < 0 || b < 0) return {};
    return { rate: (Math.pow(b / a, 1 / span) - 1) * 100, years: Math.round(span) };
  };
  const revenueGrowth = growthOf((y) => y.revenue);
  const profitGrowth = growthOf((y) => y.netIncome);

  const latest = years[years.length - 1];
  return {
    symbol,
    years,
    quarters,
    revenueCagr: revenueGrowth.rate,
    revenueSpan: revenueGrowth.years,
    earningsCagr: profitGrowth.rate,
    earningsSpan: profitGrowth.years,
    latestRoce: latest?.roce,
    latestFcf: latest?.fcf,
    latestCashConversion: latest?.cashConversion,
  };
}

/** Forward EPS estimates and analyst revision momentum (real sentiment signal). */
export async function yahooEstimates(symbol: string): Promise<EstimatesData> {
  const ySym = toYahooSymbol(symbol);
  const r = await withToken(() => yf.quoteSummary(ySym, { modules: ["earningsTrend"] }));
  const trend = r.earningsTrend?.trend ?? [];
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : undefined);

  const pick = (period: string, label: string): EstimatePeriod | undefined => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const t: any = trend.find((x) => x.period === period);
    if (!t) return undefined;
    const ee = t.earningsEstimate ?? {};
    const rev = t.epsRevisions ?? {};
    return {
      label,
      eps: num(ee.avg),
      growth: num(t.growth),
      analysts: num(ee.numberOfAnalysts),
      up30: num(rev.upLast30days),
      down30: num(rev.downLast30days),
    };
  };

  const current = pick("0y", "This year");
  const next = pick("+1y", "Next year");
  const up = current?.up30 ?? 0;
  const down = current?.down30 ?? 0;
  const netRevision30 = up - down;
  const revisionTrend: EstimatesData["revisionTrend"] =
    up + down === 0 ? "flat" : netRevision30 > 0 ? "up" : netRevision30 < 0 ? "down" : "flat";

  return { symbol, current, next, netRevision30, revisionTrend };
}

/** One odd field, such as a quarter without an estimate, fails the library's check of the whole answer. The rest is still good. */
async function companySummary(ySym: string) {
  const ask = () =>
    yf.quoteSummary(ySym, {
      modules: ["summaryProfile", "summaryDetail", "defaultKeyStatistics", "financialData", "price", "earnings"],
    });
  try {
    return await withToken(ask);
  } catch (e) {
    const partial = e instanceof Error && e.name === "FailedYahooValidationError" && "result" in e && e.result;
    if (partial) return partial as Awaited<ReturnType<typeof ask>>;
    throw e;
  }
}

/**
 * After a split or bonus the feed can keep the old number of shares for months,
 * which halves the market value (LIC, from May 2026). Profit and earnings per
 * share then point to another number, and the split itself confirms it.
 */
async function sharesNow(
  ySym: string,
  shares?: number,
  profit?: number,
  eps?: number,
  currency?: string | null
): Promise<number | undefined> {
  if (!shares || !profit || !eps || profit * eps <= 0 || (currency ?? "INR") !== "INR") return shares;
  const off = profit / eps / shares;
  if (off > 0.6 && off < 1.7) return shares;
  const chart = await fetchChart(ySym, "1y", "1d", true).catch(() => null);
  const factor = splitFactor(chart?.events?.splits);
  return factor !== 1 && Math.abs(off / factor - 1) < 0.2 ? shares * factor : shares;
}

export async function yahooFundamentals(symbol: string): Promise<FundamentalsData> {
  const ySym = toYahooSymbol(symbol);
  const r = await companySummary(ySym);
  const sd = r.summaryDetail;
  const ks = r.defaultKeyStatistics;
  const fd = r.financialData;
  const sp = r.summaryProfile;
  const price = r.price;
  const given = ks?.sharesOutstanding;
  const shares = await sharesNow(ySym, given, ks?.netIncomeToCommon, ks?.trailingEps, fd?.financialCurrency);
  const value = price?.marketCap ?? sd?.marketCap;
  // Just after a split the feed can still give the book value of an old share (Bosch, 23 Dec 2026).
  // P/B is close to P/E times return on equity, so a wide gap gives it away.
  const usual = sd?.trailingPE && fd?.returnOnEquity && fd.returnOnEquity > 0.02 ? sd.trailingPE * fd.returnOnEquity : undefined;
  const pb = ks?.priceToBook;
  const oldShare = !!usual && !!pb && (pb < usual / 4 || pb > usual * 4);
  // A fund has no accounts, and Yahoo fills its fields with zeros and shares above 100%.
  if (!sp?.sector && !value) {
    return {
      symbol,
      name: price?.longName ?? price?.shortName ?? undefined,
      summary: sp?.longBusinessSummary,
      website: sp?.website,
      fiftyTwoWeekHigh: sd?.fiftyTwoWeekHigh,
      fiftyTwoWeekLow: sd?.fiftyTwoWeekLow,
    };
  }

  return {
    symbol,
    name: price?.longName ?? price?.shortName ?? undefined,
    sector: sp?.sector,
    industry: sp?.industry,
    summary: sp?.longBusinessSummary,
    website: sp?.website,
    marketCap: value && shares && given ? value * (shares / given) : value,
    trailingPE: sd?.trailingPE,
    forwardPE: sd?.forwardPE ?? ks?.forwardPE,
    priceToBook: oldShare ? undefined : pb,
    eps: ks?.trailingEps,
    beta: sd?.beta ?? ks?.beta,
    dividendYield: sd?.dividendYield,
    bookValue: oldShare ? undefined : ks?.bookValue,
    totalRevenue: fd?.totalRevenue,
    netIncome: ks?.netIncomeToCommon,
    profitMargin: fd?.profitMargins,
    operatingMargin: fd?.operatingMargins,
    returnOnEquity: fd?.returnOnEquity,
    debtToEquity: fd?.debtToEquity,
    revenueGrowth: fd?.revenueGrowth,
    earningsGrowth: fd?.earningsGrowth,
    totalCash: fd?.totalCash,
    totalDebt: fd?.totalDebt,
    fiftyTwoWeekHigh: sd?.fiftyTwoWeekHigh,
    fiftyTwoWeekLow: sd?.fiftyTwoWeekLow,
    fiftyDayAverage: sd?.fiftyDayAverage,
    twoHundredDayAverage: sd?.twoHundredDayAverage,
    sharesOutstanding: shares,
    heldByInsiders: ks?.heldPercentInsiders,
    heldByInstitutions: ks?.heldPercentInstitutions,
    targetMeanPrice: fd?.targetMeanPrice,
    recommendationKey: fd?.recommendationKey,
    numberOfAnalysts: fd?.numberOfAnalystOpinions,
    financialCurrency: fd?.financialCurrency ?? undefined,
  };
}
