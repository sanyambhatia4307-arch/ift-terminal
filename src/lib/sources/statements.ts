import { SECTOR_OF } from "@/lib/data/sectors";
import { nseSharesIssued } from "@/lib/sources/nse";
import { fetchChart, splitFactor, toYahooSymbol, yahooQuoteLite } from "@/lib/sources/yahoo";
import type { FundamentalsData, QuarterFigures } from "@/types/market";

/**
 * Company figures worked out from the statements and a year of prices. Yahoo
 * gives both without a token, so this still answers when it refuses its ready
 * made summary. It has no forecasts, analyst views or holdings.
 */

const FLOWS = ["OperatingRevenue", "TotalRevenue", "OperatingIncome", "NetIncomeCommonStockholders", "NetIncome"];
const LEVELS = [
  "StockholdersEquity",
  "TotalEquityGrossMinorityInterest",
  "TotalDebt",
  "OrdinarySharesNumber",
  "ShareIssued",
  "CashCashEquivalentsAndShortTermInvestments",
];
const TYPES = [
  ...FLOWS.flatMap((l) => [`trailing${l}`, `quarterly${l}`, `annual${l}`]),
  ...LEVELS.flatMap((l) => [`quarterly${l}`, `annual${l}`]),
].join(",");

interface Point {
  day: number;
  value: number;
}

interface Feed {
  timeseries?: {
    result?: Array<{
      meta: { type: string[] };
      [line: string]: unknown;
    }>;
  };
}

async function statementLines(ySym: string) {
  const to = Math.floor(Date.now() / 1000);
  const url =
    `https://query1.finance.yahoo.com/ws/fundamentals-timeseries/v1/finance/timeseries/${encodeURIComponent(ySym)}` +
    `?type=${TYPES}&period1=${to - 3 * 366 * 86_400}&period2=${to}&merge=false&padTimeSeries=false`;
  const res = await fetch(url, {
    headers: { "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)" },
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Yahoo statements ${ySym} -> ${res.status}`);
  const json = (await res.json()) as Feed;

  const lines = new Map<string, Point[]>();
  let currency: string | undefined;
  for (const r of json.timeseries?.result ?? []) {
    const name = r.meta.type[0];
    const rows = (r[name] ?? []) as Array<{ asOfDate: string; currencyCode?: string; reportedValue?: { raw?: number } } | null>;
    const points = rows
      .flatMap((x) => (x?.reportedValue?.raw != null ? [{ day: Date.parse(x.asOfDate) / 86_400_000, value: x.reportedValue.raw }] : []))
      .sort((a, b) => a.day - b.day);
    lines.set(name, points);
    if (/Revenue$/.test(name)) currency ??= rows.find((x) => x?.currencyCode)?.currencyCode;
  }
  return { currency, get: (name: string) => lines.get(name) ?? [] };
}

type Lines = Awaited<ReturnType<typeof statementLines>>;

const last = (points: Point[]): Point | undefined => points[points.length - 1];

/** The first of these lines that has figures. The feed leaves different ones out for different companies. */
const oneOf = (lines: Lines, prefix: string, names: string[]): Point[] =>
  names.map((n) => lines.get(prefix + n)).find((p) => p.length) ?? [];

const sum = (points: Point[]) => points.reduce((n, p) => n + p.value, 0);

/** The last twelve months: four quarters in a row when the feed has them, else its own total, else the last full year. */
function twelveMonths(lines: Lines, names: string[]): Point | undefined {
  const four = oneOf(lines, "quarterly", names).slice(-4);
  if (four.length === 4 && four[3].day - four[0].day < 290) return { day: four[3].day, value: sum(four) };
  return last(oneOf(lines, "trailing", names)) ?? last(oneOf(lines, "annual", names));
}

/** One figure as a share of another, only when both are for the same period. */
const share = (a: Point | undefined, b: Point | undefined) =>
  a && b && b.value > 0 && a.day === b.day ? a.value / b.value : undefined;

/** The latest balance sheet has either form, so the newer one counts. */
function level(lines: Lines, names: string[]): Point[] {
  const all = [...oneOf(lines, "annual", names), ...oneOf(lines, "quarterly", names)];
  return [...new Map(all.map((p) => [p.day, p])).values()].sort((a, b) => a.day - b.day);
}

/** The latest quarter and the same one a year before */
interface Pair {
  now: Point;
  before?: number;
}

/**
 * The feed often skips the quarter of a year before. Its twelve month total is
 * the last full year, plus this year so far, less the same months a year
 * before, so those months follow from it as the company itself gave them.
 * Without that total the quarter is the year less its other three. For some
 * companies the year and the quarters are counted differently, and what is left
 * then looks nothing like a quarter, so it is not used.
 */
function quarterPair(lines: Lines, names: string[], steady: boolean): Pair | undefined {
  const quarters = oneOf(lines, "quarterly", names);
  const now = last(quarters);
  if (!now || Date.now() / 86_400_000 - now.day > 200) return undefined;
  const then = now.day - 365;
  const own = quarters.find((q) => Math.abs(q.day - then) <= 20);
  if (own) return { now, before: own.value };

  const year = oneOf(lines, "annual", names).find((y) => then <= y.day + 5 && then > y.day - 355);
  if (!year) return { now };
  const within = quarters.filter((q) => q.day <= year.day + 5 && q.day > year.day - 355);
  const soFar = quarters.filter((q) => q.day > year.day + 5);
  const earlier = within.filter((q) => q.day < then);
  const passed = Math.round((now.day - year.day) / 91.3);
  const total = oneOf(lines, "trailing", names).find((t) => Math.abs(t.day - now.day) <= 5);
  const rest =
    total && soFar.length === passed && earlier.length === passed - 1
      ? year.value + sum(soFar) - total.value - sum(earlier)
      : within.length === 3
        ? year.value - sum(within)
        : undefined;
  const size = rest === undefined ? 0 : rest / (sum(within) / within.length);
  return { now, before: steady && !(size > 0.6 && size < 1.6) ? undefined : rest };
}

/** Growth of the latest quarter on the same one a year before. From a loss there is no such rate. */
function growth(lines: Lines, names: string[], steady: boolean): number | undefined {
  const pair = quarterPair(lines, names, steady);
  return pair?.before && pair.before > 0 ? pair.now.value / pair.before - 1 : undefined;
}

const REVENUE = ["TotalRevenue", "OperatingRevenue"];
const PROFIT = ["NetIncomeCommonStockholders", "NetIncome"];

/**
 * Profit and revenue of the latest quarter for the whole group, from its
 * statements. Banks and insurers have no revenue in the usual sense, and it is
 * left out as well when four quarters do not add up to the feed's own total.
 */
export async function latestQuarter(symbol: string): Promise<QuarterFigures | undefined> {
  const lines = await statementLines(toYahooSymbol(symbol));
  const profit = quarterPair(lines, PROFIT, false);
  if (!profit) return undefined;
  const four = oneOf(lines, "quarterly", REVENUE).slice(-4);
  const total = last(oneOf(lines, "trailing", REVENUE));
  const addsUp = !total || four.length < 4 || Math.abs(sum(four) / total.value - 1) < 0.05;
  const revenue = addsUp && SECTOR_OF.get(symbol.toUpperCase()) !== "Financial Services" ? quarterPair(lines, REVENUE, true) : undefined;
  const figures = (p: Pair) => ({ now: p.now.value, before: p.before });
  return {
    end: new Date(profit.now.day * 86_400_000).toISOString().slice(0, 10),
    currency: lines.currency ?? "INR",
    profit: figures(profit),
    revenue: revenue?.now.day === profit.now.day ? figures(revenue) : undefined,
  };
}

let dollar: { rate: number; at: number } | undefined;

async function rupeesPer(currency: string | undefined): Promise<number | undefined> {
  if (!currency || currency === "INR") return 1;
  if (currency !== "USD") return undefined;
  if (!dollar || Date.now() - dollar.at > 3_600_000) dollar = { rate: (await yahooQuoteLite("INR=X")).last, at: Date.now() };
  return dollar.rate;
}

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

export async function figuresFromStatements(symbol: string): Promise<FundamentalsData> {
  const ySym = toYahooSymbol(symbol);
  const [chart, lines] = await Promise.all([fetchChart(ySym, "1y", "1d", true), statementLines(ySym)]);
  const m = chart.meta;
  const price = m.regularMarketPrice;
  // Overnight the latest close is empty, and the price is that close.
  const closes = chart.indicators.quote[0].close
    .map((c, i, all) => c ?? (i === all.length - 1 ? price : null))
    .filter((c): c is number => c != null);
  const paid = Object.values(chart.events?.dividends ?? {}).reduce((n, d) => n + d.amount, 0);

  const revenue = twelveMonths(lines, REVENUE);
  const profit = twelveMonths(lines, PROFIT);
  const equity = level(lines, ["StockholdersEquity"]);
  const equityNow = last(equity);
  const equityBefore = equityNow && equity.find((e) => Math.abs(equityNow.day - 365 - e.day) <= 45);
  const debt = last(level(lines, ["TotalDebt"]))?.value;
  // The count is from the last balance sheet, so later splits and bonus shares are added. When a company does
  // both on one day (Bosch, 23 Dec 2026), Yahoo lists only one of them, so the exchange is asked first.
  const count = last(level(lines, ["OrdinarySharesNumber", "ShareIssued"]));
  const factor = count ? splitFactor(chart.events?.splits, count.day) : 1;
  const issued = factor === 1 ? undefined : await nseSharesIssued(symbol).catch(() => undefined);
  const shares = issued ?? (count && count.value * factor);
  const all = last(level(lines, ["TotalEquityGrossMinorityInterest", "StockholdersEquity"]))?.value;
  const rate = await rupeesPer(lines.currency);

  const eps = rate && profit && shares ? (profit.value * rate) / shares : undefined;
  const bookValue = rate && equityNow && shares ? (equityNow.value * rate) / shares : undefined;

  return {
    symbol,
    partial: true,
    name: m.longName ?? m.shortName,
    sector: SECTOR_OF.get(symbol.toUpperCase()),
    marketCap: shares ? price * shares : undefined,
    trailingPE: eps && eps > 0 ? price / eps : undefined,
    priceToBook: bookValue && bookValue > 0 ? price / bookValue : undefined,
    eps,
    bookValue,
    dividendYield: closes.length > 200 ? paid / price : undefined,
    totalRevenue: revenue?.value,
    netIncome: profit?.value,
    profitMargin: share(profit, revenue),
    operatingMargin: share(twelveMonths(lines, ["OperatingIncome"]), revenue),
    returnOnEquity:
      profit && equityNow && equityNow.value > 0
        ? profit.value / mean([equityNow.value, ...(equityBefore ? [equityBefore.value] : [])])
        : undefined,
    debtToEquity: debt != null && all && all > 0 ? (debt / all) * 100 : undefined,
    revenueGrowth: growth(lines, REVENUE, true),
    earningsGrowth: growth(lines, PROFIT, false),
    totalCash: last(level(lines, ["CashCashEquivalentsAndShortTermInvestments"]))?.value,
    totalDebt: debt,
    fiftyTwoWeekHigh: m.fiftyTwoWeekHigh,
    fiftyTwoWeekLow: m.fiftyTwoWeekLow,
    fiftyDayAverage: closes.length >= 50 ? mean(closes.slice(-50)) : undefined,
    twoHundredDayAverage: closes.length >= 200 ? mean(closes.slice(-200)) : undefined,
    sharesOutstanding: shares,
    financialCurrency: lines.currency,
  };
}
