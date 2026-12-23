import { handle } from "@/lib/api-route";
import { cached } from "@/lib/cache";
import { IPO_DATA_AS_OF, IPO_LISTED, IPO_PIPELINE, type IpoDossier, type ListedIpo } from "@/lib/data/ipos";
import { getChart, getNews, getQuote } from "@/lib/market";
import type { NewsItem } from "@/types/market";

export const dynamic = "force-dynamic";

export type Ipo = IpoDossier & { news: NewsItem[] };

/** Prices are missing when the feed did not answer. */
export type Listing = ListedIpo & {
  /** First trading day, in seconds */
  since?: number;
  firstClose?: number;
  last?: number;
  changePercent?: number;
};

export interface IposPayload {
  asOf: string;
  ipos: Ipo[];
  listed: Listing[];
}

/** A search for one IPO also brings back others. Only headlines that name the company belong to it, and Paper Boat is not boAt. */
const headlines = (ipo: IpoDossier) =>
  getNews(ipo.newsQuery).then(
    (all) => all.filter((n) => new RegExp(`(?<!paper )\\b${ipo.id}\\b`, "i").test(n.title)).slice(0, 4),
    () => [] as NewsItem[]
  );

async function listing(ipo: ListedIpo): Promise<Listing> {
  try {
    const [quote, chart] = await Promise.all([getQuote(ipo.symbol), getChart(ipo.symbol, "5y", "1d")]);
    const first = chart.candles[0];
    return { ...ipo, since: first?.time, firstClose: first?.close, last: quote.last, changePercent: quote.changePercent };
  } catch {
    return ipo;
  }
}

export function GET() {
  return handle(() =>
    cached("ipos:v3", 10 * 60 * 1000, async (): Promise<IposPayload> => {
      const [news, listed] = await Promise.all([
        Promise.all(IPO_PIPELINE.map(headlines)),
        Promise.all(IPO_LISTED.map(listing)),
      ]);
      return { asOf: IPO_DATA_AS_OF, ipos: IPO_PIPELINE.map((ipo, i) => ({ ...ipo, news: news[i] })), listed };
    })
  );
}
