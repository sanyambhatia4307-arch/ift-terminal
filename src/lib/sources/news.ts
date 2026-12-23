import { XMLParser } from "fast-xml-parser";
import type { NewsItem } from "@/types/market";

const parser = new XMLParser({ ignoreAttributes: false });

interface RssItem {
  title: string;
  link: string;
  pubDate?: string;
  source?: { "#text": string } | string;
}

async function fetchRss(url: string, fallbackSource: string): Promise<NewsItem[]> {
  const res = await fetch(url, {
    headers: { "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)" },
    cache: "no-store",
    signal: AbortSignal.timeout(8_000),
  });
  if (!res.ok) throw new Error(`RSS ${url} -> ${res.status}`);
  const xml = await res.text();
  const doc = parser.parse(xml);
  const items: RssItem[] = doc?.rss?.channel?.item ?? [];
  return (Array.isArray(items) ? items : [items]).map((item) => {
    const source =
      typeof item.source === "object" ? item.source["#text"] : item.source ?? fallbackSource;
    return {
      id: `${source}:${item.link}`,
      title: String(item.title),
      link: String(item.link),
      source: String(source),
      publishedAt: item.pubDate ? new Date(item.pubDate).toISOString() : new Date().toISOString(),
    };
  });
}

/** The last good answer of each feed, so that one failed request does not empty the page. */
const lastGood = new Map<string, { items: NewsItem[]; at: number }>();
const KEEP_FOR = 6 * 3_600_000;
const KEEP_FEEDS = 60;

async function feed(url: string, name: string): Promise<NewsItem[]> {
  try {
    const items = await fetchRss(url, name).catch(() => fetchRss(url, name));
    lastGood.delete(url);
    lastGood.set(url, { items, at: Date.now() });
    if (lastGood.size > KEEP_FEEDS) lastGood.delete(lastGood.keys().next().value as string);
    return items;
  } catch (err) {
    const old = lastGood.get(url);
    if (old && Date.now() - old.at < KEEP_FOR) return old.items;
    throw err;
  }
}

export function googleNewsRss(query: string): Promise<NewsItem[]> {
  return feed(`https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=en-IN&gl=IN&ceid=IN:en`, "Google News");
}

export function etMarketsRss(): Promise<NewsItem[]> {
  return feed(
    "https://economictimes.indiatimes.com/markets/rssfeeds/1977021501.cms",
    "ET Markets"
  );
}

const OLD = 45 * 86_400_000;

/** Pages that list prices or results for a company. Google files them as news, but there is no story in them. */
const NOT_A_STORY =
  /(monthly|yearly|quarterly) (results|earnings)[, ].*(earnings for|financial summary)|target share price,|share price prediction|market cap [-\u2013] (bse|nse):|stock price & chart|live price, market cap|share price today - .* on nse|option chain: live|^compare .+ with /i;

/** Words that say nothing about the subject of a search */
const COMMON = new Set(
  "share shares stock stocks price market markets india indian bank limited ltd industries technologies company nse bse listing news and the".split(" ")
);

/**
 * Google ranks by relevance and goes back years. So the last days are asked for
 * as well, where a story has to name the subject because those matches are
 * looser, and old stories are dropped when enough recent ones are left.
 */
async function recentFirst(query: string, windows: string[]): Promise<NewsItem[]> {
  const subject = query.toLowerCase().split(/[^a-z0-9&]+/).filter((w) => w.length > 2 && !COMMON.has(w));
  const [any, ...fresh] = await Promise.all([
    googleNewsRss(query),
    ...windows.map((w) => googleNewsRss(`${query} when:${w}`).catch(() => [] as NewsItem[])),
  ]);
  const named = fresh.flat().filter((n) => !subject.length || subject.some((w) => n.title.toLowerCase().includes(w)));
  const all = [...any, ...named].filter((n) => !NOT_A_STORY.test(n.title));
  const recent = all.filter((n) => Date.now() - Date.parse(n.publishedAt) < OLD);
  return recent.length >= 8 ? recent : all;
}

/** The same headline from two outlets counts once. */
function distinct(items: NewsItem[]): NewsItem[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = item.title.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 60);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** Stories from a span of days, best match first, for something that has already happened. */
export async function newsBetween(query: string, from: number, to: number): Promise<NewsItem[]> {
  const day = (t: number) => new Date(t).toISOString().slice(0, 10);
  const items = await googleNewsRss(`${query} after:${day(from)} before:${day(to)}`);
  return distinct(items.filter((n) => !NOT_A_STORY.test(n.title)));
}

/** Aggregate, dedupe near-identical headlines, newest first. An empty list means that nothing matched. */
export async function aggregatedNews(query?: string): Promise<NewsItem[]> {
  const feeds = query
    ? [recentFirst(query, ["2d", "7d"])]
    : [recentFirst("indian stock market nifty sensex", ["1d"]), etMarketsRss()];

  const settled = await Promise.allSettled(feeds);
  const all = settled
    .filter((r): r is PromiseFulfilledResult<NewsItem[]> => r.status === "fulfilled")
    .flatMap((r) => r.value);

  if (settled.every((r) => r.status === "rejected")) throw new Error("All news sources failed");

  return distinct(all).sort(
    (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
  );
}
