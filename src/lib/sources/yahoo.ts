import { INDEX_YAHOO } from "@/lib/data/index-symbols";
import YahooFinance from "yahoo-finance2";
import type {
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

async function fetchChart(
  symbol: string,
  range: string,
  interval: string
): Promise<YChart["chart"]["result"][0]> {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
    symbol
  )}?range=${range}&interval=${interval}&includePrePost=false`;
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

type ChartMeta = YChart["chart"]["result"][0]["meta"];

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

export async function yahooChart(
  symbol: string,
  range = "1y",
  interval = "1d"
): Promise<ChartResult> {
  const ySym = toYahooSymbol(symbol);
  const result = await fetchChart(ySym, range, interval);
  const ts = result.timestamp ?? [];
  const q = result.indicators.quote[0];
  const candles = ts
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
  const ySym = toYahooSymbol(symbol);
  const result = await fetchChart(ySym, "1d", "5m");
  const m = result.meta;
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
  return settled
    .filter((r): r is PromiseFulfilledResult<StockQuote> => r.status === "fulfilled")
    .map((r) => r.value);
}

export async function yahooSearch(q: string): Promise<SearchResult[]> {
  const url = `https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(
    q
  )}&quotesCount=12&newsCount=0`;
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
  const results = json.quotes
    .filter((r) => r.quoteType === "EQUITY" || r.quoteType === "INDEX")
    .map((r) => ({
      symbol: r.symbol,
      name: r.longname ?? r.shortname ?? r.symbol,
      exchange: r.exchDisp ?? r.exchange,
      type: r.quoteType,
    }));
  // Indian listings first: this is an Indian markets terminal.
  return results.sort((a, b) => {
    const ai = a.symbol.endsWith(".NS") || a.symbol.endsWith(".BO") ? 0 : 1;
    const bi = b.symbol.endsWith(".NS") || b.symbol.endsWith(".BO") ? 0 : 1;
    return ai - bi;
  });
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
  const r = await yf.quoteSummary(ySym, { modules: ["earningsHistory"] });
  return (r.earningsHistory?.history ?? []).map((h) => ({
    quarter: h.quarter ? new Date(h.quarter).toISOString().slice(0, 10) : "n/a",
    epsActual: h.epsActual ?? undefined,
    epsEstimate: h.epsEstimate ?? undefined,
    surprisePercent: h.surprisePercent != null ? h.surprisePercent * 100 : undefined,
  }));
}

/** Next earnings window for a symbol (start/end can differ until confirmed). */
export async function yahooEarningsDates(
  symbol: string
): Promise<{ start?: Date; end?: Date } | null> {
  const ySym = toYahooSymbol(symbol);
  const r = await yf.quoteSummary(ySym, { modules: ["calendarEvents"] });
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
        cashConversion: pctOf(fcf, netIncome),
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

  const cagr = (pick: (y: FinancialYear) => number | undefined) => {
    const series = years.map(pick).filter((x): x is number => x != null && x > 0);
    if (series.length < 2) return undefined;
    const yrs = series.length - 1;
    return (Math.pow(series[series.length - 1] / series[0], 1 / yrs) - 1) * 100;
  };

  const latest = years[years.length - 1];
  return {
    symbol,
    years,
    quarters,
    revenueCagr: cagr((y) => y.revenue),
    earningsCagr: cagr((y) => y.netIncome),
    latestRoce: latest?.roce,
    latestFcf: latest?.fcf,
    latestCashConversion: latest?.cashConversion,
  };
}

/** Forward EPS estimates and analyst revision momentum (real sentiment signal). */
export async function yahooEstimates(symbol: string): Promise<EstimatesData> {
  const ySym = toYahooSymbol(symbol);
  const r = await yf.quoteSummary(ySym, { modules: ["earningsTrend"] });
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
    return await ask();
  } catch (e) {
    const partial = e instanceof Error && e.name === "FailedYahooValidationError" && "result" in e && e.result;
    if (partial) return partial as Awaited<ReturnType<typeof ask>>;
    throw e;
  }
}

export async function yahooFundamentals(symbol: string): Promise<FundamentalsData> {
  const r = await companySummary(toYahooSymbol(symbol));
  const sd = r.summaryDetail;
  const ks = r.defaultKeyStatistics;
  const fd = r.financialData;
  const sp = r.summaryProfile;
  const price = r.price;
  return {
    symbol,
    name: price?.longName ?? price?.shortName ?? undefined,
    sector: sp?.sector,
    industry: sp?.industry,
    summary: sp?.longBusinessSummary,
    website: sp?.website,
    marketCap: price?.marketCap ?? sd?.marketCap,
    trailingPE: sd?.trailingPE,
    forwardPE: sd?.forwardPE ?? ks?.forwardPE,
    priceToBook: ks?.priceToBook,
    eps: ks?.trailingEps,
    beta: sd?.beta ?? ks?.beta,
    dividendYield: sd?.dividendYield,
    bookValue: ks?.bookValue,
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
    sharesOutstanding: ks?.sharesOutstanding,
    heldByInsiders: ks?.heldPercentInsiders,
    heldByInstitutions: ks?.heldPercentInstitutions,
    targetMeanPrice: fd?.targetMeanPrice,
    recommendationKey: fd?.recommendationKey,
    numberOfAnalysts: fd?.numberOfAnalystOpinions,
    financialCurrency: fd?.financialCurrency ?? undefined,
  };
}
