import { cached } from "@/lib/cache";
import { getChart, getFundamentals } from "@/lib/market";
import type { FundamentalsData } from "@/types/market";

/**
 * Beta worked out from a year of daily returns against the Nifty 50. The one
 * Yahoo publishes for Indian shares is far too low (0.15 for Reliance, 0.02
 * for Infosys), so this one is used on every page.
 */

const MARKET = "NIFTY 50";

/** Closes by calendar day in India. Returns run over the days both series have, so a lost day cannot skew them. */
async function dailyCloses(symbol: string): Promise<Map<number, number>> {
  const { candles } = await getChart(symbol, "1y", "1d");
  return new Map(candles.filter((c) => c.close > 0).map((c) => [Math.floor((c.time + 19_800) / 86_400), c.close]));
}

/** Null when the history is too short. */
export function getBeta(symbol: string): Promise<number | null> {
  return cached(`beta:v2:${symbol}`, 6 * 60 * 60 * 1000, async () => {
    const [stock, market] = await Promise.all([dailyCloses(symbol), dailyCloses(MARKET)]);
    const days = [...stock.keys()].filter((d) => market.has(d)).sort((a, b) => a - b);
    const xs: number[] = [];
    const ys: number[] = [];
    for (let i = 1; i < days.length; i++) {
      xs.push(market.get(days[i])! / market.get(days[i - 1])! - 1);
      ys.push(stock.get(days[i])! / stock.get(days[i - 1])! - 1);
    }
    if (xs.length < 60) return null;
    const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;
    const mx = mean(xs);
    const my = mean(ys);
    let cov = 0;
    let varx = 0;
    for (let i = 0; i < xs.length; i++) {
      cov += (xs[i] - mx) * (ys[i] - my);
      varx += (xs[i] - mx) ** 2;
    }
    if (varx === 0) return null;
    return Math.round((cov / varx) * 100) / 100;
  });
}

/** Company figures with this beta in place of the published one. */
export async function getCompany(symbol: string): Promise<FundamentalsData> {
  const [figures, beta] = await Promise.all([getFundamentals(symbol), getBeta(symbol).catch(() => null)]);
  return { ...figures, beta: beta ?? undefined };
}

export async function getBetas(symbols: string[]): Promise<Record<string, number>> {
  const out: Record<string, number> = {};
  await Promise.all(
    symbols.map(async (s) => {
      const b = await getBeta(s).catch(() => null);
      if (b != null) out[s] = b;
    })
  );
  return out;
}
