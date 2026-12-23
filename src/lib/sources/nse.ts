import type {
  Candle,
  IndexQuote,
  MarketStatusInfo,
  Mover,
  OptionChainData,
  OptionStrikeRow,
  ShareholdingData,
  ShareholdingQuarter,
} from "@/types/market";

/**
 * NSE's public JSON API sits behind Akamai. Some endpoints answer directly,
 * others need the cookies of a landing page. We keep one short session per
 * address and server process, and try once more with a fresh one.
 *
 * In December 2026 the exchange began sending visitors from nseindia.com to
 * nseindia.in. A redirected call loses its cookies, so the new address goes
 * first and the old one stays as the second choice.
 */
const HOSTS = ["https://www.nseindia.in", "https://www.nseindia.com"];
const SESSION_TTL_MS = 4 * 60 * 1000;
/** All attempts for one call together, so a silent exchange never holds a page up. */
const DEADLINE_MS = 14_000;

const BROWSER_HEADERS: Record<string, string> = {
  "User-Agent":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
  Accept: "*/*",
  "Accept-Language": "en-US,en;q=0.9",
};

const sessions = new Map<string, { cookie: string; fetchedAt: number }>();

function liveCookie(host: string): string | undefined {
  const s = sessions.get(host);
  return s && Date.now() - s.fetchedAt < SESSION_TTL_MS ? s.cookie : undefined;
}

async function freshCookie(host: string, signal: AbortSignal): Promise<string> {
  const res = await fetch(`${host}/market-data/live-equity-market`, {
    headers: { ...BROWSER_HEADERS, Referer: `${host}/`, Accept: "text/html,application/xhtml+xml" },
    cache: "no-store",
    signal,
  });
  const cookie = res.headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .join("; ");
  sessions.set(host, { cookie, fetchedAt: Date.now() });
  return cookie;
}

/** The endpoint itself is missing, so asking again cannot help. */
class NotThere extends Error {}

async function nseJson<T>(path: string): Promise<T> {
  const deadline = AbortSignal.timeout(DEADLINE_MS);
  const within = (ms: number) => AbortSignal.any([deadline, AbortSignal.timeout(ms)]);

  const attempt = async (host: string, cookie?: string) => {
    const res = await fetch(`${host}${path}`, {
      headers: {
        ...BROWSER_HEADERS,
        Referer: `${host}/`,
        Accept: "application/json",
        ...(cookie ? { Cookie: cookie } : {}),
      },
      cache: "no-store",
      signal: within(8_000),
    });
    if (res.status === 404) throw new NotThere(`NSE ${path} -> 404`);
    if (!res.ok) throw new Error(`NSE ${path} -> ${res.status}`);
    const text = await res.text();
    if (text.trimStart().startsWith("<")) throw new Error(`NSE ${path} -> HTML block page`);
    return JSON.parse(text) as T;
  };

  let last: unknown;
  for (const host of HOSTS) {
    for (const cookie of [async () => liveCookie(host), () => freshCookie(host, within(5_000))]) {
      try {
        return await attempt(host, await cookie());
      } catch (err) {
        if (err instanceof NotThere) throw err;
        last = err;
        if (deadline.aborted) throw err;
      }
    }
  }
  throw last;
}

interface NseIndexRow {
  key: string;
  index: string;
  indexSymbol: string;
  last: number;
  variation: number;
  percentChange: number;
  open: number;
  high: number;
  low: number;
  previousClose: number;
  yearHigh: number;
  yearLow: number;
  pe: string;
  pb: string;
  dy: string;
  advances?: string;
  declines?: string;
  unchanged?: string;
}

function toIndexQuote(row: NseIndexRow): IndexQuote {
  return {
    symbol: row.indexSymbol,
    name: row.index,
    last: row.last,
    change: row.variation,
    changePercent: row.percentChange,
    open: row.open,
    high: row.high,
    low: row.low,
    previousClose: row.previousClose,
    yearHigh: row.yearHigh,
    yearLow: row.yearLow,
    pe: parseFloat(row.pe) || undefined,
    pb: parseFloat(row.pb) || undefined,
    divYield: parseFloat(row.dy) || undefined,
    advances: row.advances ? parseInt(row.advances) : undefined,
    declines: row.declines ? parseInt(row.declines) : undefined,
    unchanged: row.unchanged ? parseInt(row.unchanged) : undefined,
    category: row.key,
  };
}

export async function nseAllIndices(): Promise<IndexQuote[]> {
  const data = await nseJson<{ data: NseIndexRow[] }>("/api/allIndices");
  return data.data.map(toIndexQuote);
}

interface NseIndexDay {
  EOD_TIMESTAMP: string; // 22-DEC-2026
  EOD_OPEN_INDEX_VAL: number;
  EOD_HIGH_INDEX_VAL: number;
  EOD_LOW_INDEX_VAL: number;
  EOD_CLOSE_INDEX_VAL: number;
}

const DAY_MS = 86_400_000;

/** Daily candles of an index from the exchange, for the few that Yahoo has no history for. One call returns at most 70 days. */
export async function nseIndexHistory(index: string, days: number): Promise<Candle[]> {
  const stamp = (t: number) => new Date(t).toLocaleDateString("en-GB", { timeZone: "Asia/Kolkata" }).replace(/\//g, "-");
  const now = Date.now();
  const span = 90;
  const parts = await Promise.all(
    Array.from({ length: Math.ceil(days / span) }, (_, i) => {
      const to = now - i * span * DAY_MS;
      const from = to - (span - 1) * DAY_MS;
      return nseJson<{ data: NseIndexDay[] }>(
        `/api/historicalOR/indicesHistory?indexType=${encodeURIComponent(index)}&from=${stamp(from)}&to=${stamp(to)}`
      );
    })
  );
  return parts
    .flatMap((p) => p.data ?? [])
    .map((d) => {
      const [day, month, year] = d.EOD_TIMESTAMP.split("-");
      const m = MONTHS[month.charAt(0) + month.slice(1).toLowerCase()];
      return {
        time: Date.UTC(Number(year), m, Number(day), 3, 45) / 1000, // 09:15 in India
        open: d.EOD_OPEN_INDEX_VAL,
        high: d.EOD_HIGH_INDEX_VAL,
        low: d.EOD_LOW_INDEX_VAL,
        close: d.EOD_CLOSE_INDEX_VAL,
      };
    })
    .filter((c) => c.close > 0 && c.time * 1000 >= now - days * DAY_MS)
    .sort((a, b) => a.time - b.time);
}

/** How many shares a company has issued today, by the exchange's own count. */
export async function nseSharesIssued(symbol: string): Promise<number | undefined> {
  const r = await nseJson<{ equityResponse?: Array<{ tradeInfo?: { issuedSize?: number } }> }>(
    `/api/NextApi/apiClient/GetQuoteApi?functionName=getSymbolData&marketType=N&series=EQ&symbol=${encodeURIComponent(symbol)}`
  );
  return r.equityResponse?.[0]?.tradeInfo?.issuedSize || undefined;
}

interface NseMarketState {
  market: string;
  marketStatus: string;
  tradeDate: string;
  index: string;
  last: number | string;
  percentChange: number | string;
  marketStatusMessage: string;
}

export async function nseMarketStatus(): Promise<MarketStatusInfo> {
  const data = await nseJson<{ marketState: NseMarketState[] }>("/api/marketStatus");
  const cm =
    data.marketState.find((m) => m.market === "Capital Market") ?? data.marketState[0];
  return {
    market: cm.market,
    status: cm.marketStatus,
    message: cm.marketStatusMessage,
    tradeDate: cm.tradeDate,
    isOpen: cm.marketStatus.toLowerCase() === "open",
    indexLast: typeof cm.last === "number" ? cm.last : undefined,
    indexChangePercent:
      typeof cm.percentChange === "number" ? cm.percentChange : undefined,
  };
}

export interface FiiDiiFlow {
  category: string; // "FII/FPI" | "DII"
  date: string;
  buyValue: number;
  sellValue: number;
  netValue: number; // ₹ crore
}

export async function nseFiiDii(): Promise<FiiDiiFlow[]> {
  const rows = await nseJson<
    Array<{ category: string; date: string; buyValue: string; sellValue: string; netValue: string }>
  >("/api/fiidiiTradeReact");
  return rows.map((r) => ({
    category: r.category,
    date: r.date,
    buyValue: parseFloat(r.buyValue),
    sellValue: parseFloat(r.sellValue),
    netValue: parseFloat(r.netValue),
  }));
}

export interface LargeDeal {
  type: "BULK" | "BLOCK" | "SHORT";
  symbol: string;
  name: string;
  clientName: string;
  buySell: "BUY" | "SELL";
  qty: number;
  price: number; // weighted avg trade price
  date: string;
}

interface NseDealRow {
  buySell: string;
  clientName: string;
  date: string;
  name: string;
  qty: string;
  symbol: string;
  watp: string;
}

export async function nseLargeDeals(): Promise<{ asOn: string; deals: LargeDeal[] }> {
  const data = await nseJson<{
    as_on_date: string;
    BULK_DEALS_DATA?: NseDealRow[];
    BLOCK_DEALS_DATA?: NseDealRow[];
    SHORT_DEALS_DATA?: NseDealRow[];
  }>("/api/snapshot-capital-market-largedeal");

  const map = (rows: NseDealRow[] | undefined, type: LargeDeal["type"]): LargeDeal[] =>
    (rows ?? []).map((r) => ({
      type,
      symbol: r.symbol,
      name: r.name,
      clientName: r.clientName,
      buySell: r.buySell === "BUY" ? "BUY" : "SELL",
      qty: parseInt(r.qty) || 0,
      price: parseFloat(r.watp) || 0,
      date: r.date,
    }));

  return {
    asOn: data.as_on_date,
    deals: [
      ...map(data.BLOCK_DEALS_DATA, "BLOCK"),
      ...map(data.BULK_DEALS_DATA, "BULK"),
    ].sort((a, b) => b.qty * b.price - a.qty * a.price),
  };
}

/* ---- Options / OI (index derivatives) ---- */

interface OcLeg {
  openInterest?: number;
  changeinOpenInterest?: number;
  impliedVolatility?: number;
}
interface OcRow {
  strikePrice: number;
  CE?: OcLeg;
  PE?: OcLeg;
}

/** Option-chain snapshot for an index derivative (NIFTY/BANKNIFTY/FINNIFTY/MIDCPNIFTY). */
export async function nseOptionChain(symbol: string): Promise<OptionChainData> {
  const sym = symbol.toUpperCase();
  const ci = await nseJson<{ expiryDates?: string[] }>(
    `/api/option-chain-contract-info?symbol=${encodeURIComponent(sym)}`
  );
  const expiry = ci.expiryDates?.[0];
  if (!expiry) throw new Error(`No option expiry for ${sym}`);

  const oc = await nseJson<{
    records?: { data?: OcRow[]; underlyingValue?: number };
    filtered?: { CE?: { totOI?: number }; PE?: { totOI?: number } };
  }>(`/api/option-chain-v3?type=Indices&symbol=${encodeURIComponent(sym)}&expiry=${encodeURIComponent(expiry)}`);

  const data = oc.records?.data ?? [];
  const underlying = oc.records?.underlyingValue;
  const all: OptionStrikeRow[] = data
    .filter((d) => d.CE || d.PE)
    .map((d) => ({
      strike: d.strikePrice,
      ceOI: d.CE?.openInterest,
      ceChg: d.CE?.changeinOpenInterest,
      peOI: d.PE?.openInterest,
      peChg: d.PE?.changeinOpenInterest,
      ceIV: d.CE?.impliedVolatility || undefined,
      peIV: d.PE?.impliedVolatility || undefined,
    }));

  const totalCallOI = oc.filtered?.CE?.totOI ?? all.reduce((a, r) => a + (r.ceOI ?? 0), 0);
  const totalPutOI = oc.filtered?.PE?.totOI ?? all.reduce((a, r) => a + (r.peOI ?? 0), 0);
  const pcr = totalCallOI > 0 ? Math.round((totalPutOI / totalCallOI) * 100) / 100 : undefined;

  const maxBy = (sel: (r: OptionStrikeRow) => number) =>
    all.length ? all.reduce((m, r) => (sel(r) > sel(m) ? r : m), all[0]).strike : undefined;
  const resistance = maxBy((r) => r.ceOI ?? 0); // call writers defend above
  const support = maxBy((r) => r.peOI ?? 0); // put writers defend below

  // Max pain: strike that minimises total option-writer payout at expiry.
  let maxPain: number | undefined;
  let best = Infinity;
  for (const cand of all) {
    const P = cand.strike;
    let loss = 0;
    for (const r of all) {
      loss += (r.ceOI ?? 0) * Math.max(0, P - r.strike) + (r.peOI ?? 0) * Math.max(0, r.strike - P);
    }
    if (loss < best) {
      best = loss;
      maxPain = P;
    }
  }

  // Keep the ~14 strikes nearest the money for the table.
  const rows = underlying
    ? [...all]
        .sort((a, b) => Math.abs(a.strike - underlying) - Math.abs(b.strike - underlying))
        .slice(0, 14)
        .sort((a, b) => a.strike - b.strike)
    : all;

  return { symbol: sym, underlying, expiry, pcr, maxPain, support, resistance, totalCallOI, totalPutOI, rows };
}

/* ---------- shareholding, by quarter ---------- */

const MONTHS: Record<string, number> = {
  Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11,
};
function parseNseDate(d: string): number {
  const [dd, mon, yyyy] = d.split("-");
  return new Date(Number(yyyy), MONTHS[mon] ?? 0, Number(dd)).getTime();
}

/** Quarterly promoter / public holding trend from NSE corporate filings. */
export async function nseShareholding(symbol: string): Promise<ShareholdingData> {
  const r = await nseJson<{
    shareholdings_patterns?: { data?: Record<string, Array<Record<string, string>>> };
  }>(`/api/top-corp-info?symbol=${encodeURIComponent(symbol.toUpperCase())}&market=equities`);

  const data = r.shareholdings_patterns?.data ?? {};
  const val = (arr: Array<Record<string, string>>, key: string) => {
    const o = arr.find((x) => key in x);
    const n = o ? parseFloat(o[key]) : NaN;
    return Number.isFinite(n) ? n : undefined;
  };
  const quarters: ShareholdingQuarter[] = Object.entries(data)
    .map(([date, arr]) => ({
      date,
      promoter: val(arr, "Promoter & Promoter Group"),
      publicHolding: val(arr, "Public"),
    }))
    .sort((a, b) => parseNseDate(a.date) - parseNseDate(b.date));

  const withProm = quarters.filter((q) => q.promoter != null);
  const promoterLatest = withProm.length ? withProm[withProm.length - 1].promoter : undefined;
  const promoterChange =
    withProm.length >= 2 ? (withProm[withProm.length - 1].promoter! - withProm[0].promoter!) : undefined;
  const trend: ShareholdingData["trend"] =
    promoterChange == null ? "stable" : promoterChange > 0.3 ? "rising" : promoterChange < -0.3 ? "falling" : "stable";

  return { symbol: symbol.toUpperCase(), quarters, promoterLatest, promoterChange, trend };
}

const noon = (date: string) => new Date(`${date} 12:00:00 GMT+0530`);

/**
 * The next results day of every company that has announced one. Companies must
 * tell the exchange before the board meets, so these dates are official.
 */
export async function nseUpcomingResults(): Promise<Map<string, Date>> {
  const rows = await nseJson<Array<{ symbol: string; purpose: string; date: string }>>("/api/event-calendar?index=equities");
  const from = Date.now() - 36 * 3_600_000;
  const next = new Map<string, Date>();
  for (const r of rows) {
    const day = noon(r.date);
    if (!/results/i.test(r.purpose) || !(day.getTime() > from)) continue;
    const known = next.get(r.symbol);
    if (!known || day < known) next.set(r.symbol, day);
  }
  return next;
}

/** Historical board-meeting dates for financial results (newest first). */
export async function nseResultsDates(symbol: string, limit = 9): Promise<Date[]> {
  const rows = await nseJson<
    Array<{ symbol: string; purpose: string; date: string }>
  >(`/api/event-calendar?index=equities&symbol=${encodeURIComponent(symbol)}`);
  const seen = new Set<string>(); // NSE sometimes lists duplicate entries per date
  return rows
    .filter((r) => /financial results|results/i.test(r.purpose))
    .filter((r) => (seen.has(r.date) ? false : (seen.add(r.date), true)))
    .map((r) => noon(r.date))
    .filter((d) => !Number.isNaN(d.getTime()) && d.getTime() < Date.now())
    .sort((a, b) => b.getTime() - a.getTime())
    .slice(0, limit);
}

interface NseStockRow {
  symbol: string;
  lastPrice: number;
  change: number;
  pChange: number;
  totalTradedVolume?: number;
  meta?: { companyName?: string };
  priority?: number;
}

export interface NseConstituents {
  stocks: Mover[];
  advances?: number;
  declines?: number;
  unchanged?: number;
}

/** The stocks of an index. Needs the cookie session. */
export async function nseIndexConstituents(index: string): Promise<NseConstituents> {
  const data = await nseJson<{
    data: NseStockRow[];
    advance?: { advances: string; declines: string; unchanged: string };
  }>(`/api/equity-stockIndices?index=${encodeURIComponent(index)}`);

  const stocks = data.data
    .filter((r) => r.priority !== 1 && r.symbol !== index)
    .map((r) => ({
      symbol: r.symbol,
      name: r.meta?.companyName,
      last: r.lastPrice,
      change: r.change,
      changePercent: r.pChange,
      volume: r.totalTradedVolume,
    }));

  return {
    stocks,
    advances: data.advance ? parseInt(data.advance.advances) : undefined,
    declines: data.advance ? parseInt(data.advance.declines) : undefined,
    unchanged: data.advance ? parseInt(data.advance.unchanged) : undefined,
  };
}
