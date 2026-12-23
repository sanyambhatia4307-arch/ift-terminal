import { cached } from "@/lib/cache";
import { getIndices } from "@/lib/market";
import { nseFiiDii, type FiiDiiFlow } from "@/lib/sources/nse";
import { yahooQuotes } from "@/lib/sources/yahoo";
import type { StockQuote } from "@/types/market";

/**
 * What moved outside India: world shares, US futures, the rupee, commodities,
 * rates, crypto, fund flows and volatility, plus a rule-based list of anything
 * unusual. Every sentence here is written to be read as it stands.
 */

interface GlobalSymbol {
  symbol: string;
  label: string;
  group: "US" | "US Futures" | "Europe" | "Asia" | "FX & Rates" | "Commodities" | "Crypto";
  anomalyPct: number; // |change %| that makes it noteworthy
}

const GLOBAL_SYMBOLS: GlobalSymbol[] = [
  { symbol: "^GSPC", label: "S&P 500", group: "US", anomalyPct: 1.2 },
  { symbol: "^IXIC", label: "Nasdaq", group: "US", anomalyPct: 1.5 },
  { symbol: "^DJI", label: "Dow Jones", group: "US", anomalyPct: 1.2 },
  { symbol: "ES=F", label: "S&P 500 futures", group: "US Futures", anomalyPct: 1.0 },
  { symbol: "NQ=F", label: "Nasdaq futures", group: "US Futures", anomalyPct: 1.2 },
  { symbol: "^FTSE", label: "FTSE 100", group: "Europe", anomalyPct: 1.2 },
  { symbol: "^GDAXI", label: "DAX", group: "Europe", anomalyPct: 1.4 },
  { symbol: "^N225", label: "Nikkei 225", group: "Asia", anomalyPct: 1.5 },
  { symbol: "^HSI", label: "Hang Seng", group: "Asia", anomalyPct: 1.5 },
  { symbol: "INR=X", label: "US dollar in rupees", group: "FX & Rates", anomalyPct: 0.4 },
  { symbol: "^TNX", label: "US 10 year yield", group: "FX & Rates", anomalyPct: 2.0 },
  { symbol: "BZ=F", label: "Brent crude", group: "Commodities", anomalyPct: 2.5 },
  { symbol: "GC=F", label: "Gold", group: "Commodities", anomalyPct: 1.5 },
  { symbol: "BTC-USD", label: "Bitcoin", group: "Crypto", anomalyPct: 4.0 },
];

export interface GlobalQuote extends StockQuote {
  label: string;
  group: GlobalSymbol["group"];
}

export interface Anomaly {
  severity: "high" | "medium";
  text: string;
}

export interface MarketPulse {
  global: GlobalQuote[];
  flows: FiiDiiFlow[] | null;
  vix?: { last: number; changePercent: number };
  anomalies: Anomaly[];
  summary: string;
  generatedAt: number;
}

const crore = (v: number) =>
  `₹${Math.abs(v).toLocaleString("en-IN", { maximumFractionDigits: 0 })} crore`;

/** "23-Dec-2026" becomes "23 December". */
function longDay(date: string): string {
  const d = new Date(`${date.replace(/-/g, " ")} 12:00 UTC`);
  return Number.isNaN(d.getTime())
    ? date
    : d.toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });
}

const signed = (v: number, digits = 1) => `${v < 0 ? "fell" : "rose"} ${Math.abs(v).toFixed(digits)}%`;

const WHY: Partial<Record<string, string>> = {
  "BZ=F": "Oil prices matter for refiners, airlines and paint makers.",
  "GC=F": "Gold often rises when investors want safety.",
  "^TNX": "Higher US yields can pull money out of Indian shares.",
  "BTC-USD": "Crypto often shows how much risk traders want to take.",
};

function detectAnomalies(
  global: GlobalQuote[],
  flows: FiiDiiFlow[] | null,
  vix?: { last: number; changePercent: number }
): Anomaly[] {
  const anomalies: Anomaly[] = [];

  for (const q of global) {
    const cfg = GLOBAL_SYMBOLS.find((g) => g.symbol === q.symbol);
    if (!cfg || Math.abs(q.changePercent) < cfg.anomalyPct) continue;
    const text =
      q.symbol === "INR=X"
        ? `The rupee ${q.changePercent > 0 ? "weakened" : "strengthened"} ${Math.abs(q.changePercent).toFixed(1)}% to ${q.last.toFixed(2)} a dollar.`
        : `${cfg.label} ${signed(q.changePercent)}, more than usual for a day.${WHY[q.symbol] ? ` ${WHY[q.symbol]}` : ""}`;
    anomalies.push({
      severity: Math.abs(q.changePercent) >= cfg.anomalyPct * 1.8 ? "high" : "medium",
      text,
    });
  }

  if (vix) {
    if (vix.last >= 20) {
      anomalies.push({
        severity: "high",
        text: `India VIX is at ${vix.last.toFixed(1)}, which is high. Options cost more and prices can swing widely in a day.`,
      });
    } else if (Math.abs(vix.changePercent) >= 8) {
      anomalies.push({
        severity: "medium",
        text: `India VIX ${signed(vix.changePercent)}, so traders now expect ${vix.changePercent > 0 ? "larger" : "smaller"} moves.`,
      });
    }
  }

  if (flows) {
    const fii = flows.find((f) => f.category.startsWith("FII"));
    const dii = flows.find((f) => f.category === "DII");
    const opposed = !!fii && !!dii && fii.netValue < -1000 && dii.netValue > 1000;
    if (fii && (opposed || Math.abs(fii.netValue) >= 3000)) {
      anomalies.push({
        severity: Math.abs(fii.netValue) >= 6000 ? "high" : "medium",
        text: `Foreign funds ${fii.netValue < 0 ? "sold" : "bought"} ${crore(fii.netValue)} on ${longDay(fii.date)}.${
          opposed && dii ? ` Domestic funds bought ${crore(dii.netValue)}.` : ""
        }`,
      });
    }
  }

  return anomalies.sort((a, b) => (a.severity === "high" ? 0 : 1) - (b.severity === "high" ? 0 : 1));
}

/** One or two plain sentences on the world outside India. */
function buildSummary(global: GlobalQuote[]): string {
  const avg = (group: GlobalSymbol["group"]) => {
    const xs = global.filter((g) => g.group === group);
    return xs.length ? xs.reduce((a, q) => a + q.changePercent, 0) / xs.length : null;
  };
  const us = avg("US");
  const fut = avg("US Futures");
  const asia = avg("Asia");

  const out: string[] = [];
  // New York trades from the evening until past midnight in India. Its prices are at most a quarter of an hour old then.
  const trading = global.some((g) => g.group === "US" && g.asOf && Date.now() / 1000 - g.asOf < 30 * 60);
  if (us !== null && trading) {
    out.push(`US shares are ${us > 0.3 ? "higher" : us < -0.3 ? "lower" : "little changed"} in trading now.`);
  } else if (us !== null) {
    const close = us > 0.3 ? "closed firm" : us < -0.3 ? "closed weak" : "closed flat";
    const same = fut === null || Math.abs(fut) <= 0.2 ? 0 : Math.sign(fut);
    const usDir = us > 0.3 ? 1 : us < -0.3 ? -1 : 0;
    const ahead =
      fut === null
        ? ""
        : same === 0
          ? ", and futures are flat"
          : `${usDir !== 0 && usDir !== same ? ", but" : ", and"} futures point ${same > 0 ? "higher" : "lower"}`;
    out.push(`US shares ${close}${ahead}.`);
  }
  if (asia !== null) {
    out.push(asia > 0.3 ? "Asian markets are higher." : asia < -0.3 ? "Asian markets are lower." : "Asian markets are mixed.");
  }
  return out.join(" ");
}

export function getMarketPulse(): Promise<MarketPulse> {
  return cached("market-pulse", 2 * 60 * 1000, async () => {
    const [quotes, flows, indices] = await Promise.all([
      yahooQuotes(GLOBAL_SYMBOLS.map((g) => g.symbol)),
      nseFiiDii().catch(() => null),
      getIndices().catch(() => null),
    ]);

    const global: GlobalQuote[] = quotes.map((q) => {
      const cfg = GLOBAL_SYMBOLS.find((g) => g.symbol === q.symbol)!;
      return { ...q, label: cfg.label, group: cfg.group };
    });

    const vixIdx = indices?.all.find((i) => i.symbol === "INDIA VIX");
    const vix = vixIdx ? { last: vixIdx.last, changePercent: vixIdx.changePercent } : undefined;

    const anomalies = detectAnomalies(global, flows, vix);

    return {
      global,
      flows,
      vix,
      anomalies,
      summary: buildSummary(global),
      generatedAt: Date.now(),
    };
  });
}
