import { handle } from "@/lib/api-route";
import { constituentsFor } from "@/lib/data/constituents";
import { getMarketCaps, getQuotes } from "@/lib/market";

export const dynamic = "force-dynamic";

/** Market values take a while on a cold start, so prices never wait long for them. */
const CAP_WAIT_MS = 1500;

export function GET(req: Request) {
  return handle(async () => {
    const index = (new URL(req.url).searchParams.get("index") ?? "").trim();
    const symbols = constituentsFor(index);
    if (!symbols) return { index, supported: false, stocks: [] };
    const [quotes, caps] = await Promise.all([
      getQuotes(symbols),
      Promise.race([
        getMarketCaps(symbols).catch(() => ({}) as Record<string, number>),
        new Promise<Record<string, number>>((done) => setTimeout(() => done({}), CAP_WAIT_MS)),
      ]),
    ]);
    const stocks = quotes
      .map((q) => ({ ...q, marketCap: q.marketCap ?? caps[q.symbol] }))
      .sort((a, b) => b.changePercent - a.changePercent);
    return { index, supported: true, stocks };
  });
}
