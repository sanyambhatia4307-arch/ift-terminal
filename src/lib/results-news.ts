import { getFundamentals, getNews } from "@/lib/market";
import { companyName, shortName } from "@/lib/names";
import { newsBetween } from "@/lib/sources/news";
import { nseResultsDates } from "@/lib/sources/nse";
import { latestQuarter } from "@/lib/sources/statements";
import type { NewsItem, QuarterFigures } from "@/types/market";

/** A company's last results: the day, the figures and the headlines about them. */
export interface ResultsNews {
  symbol: string;
  company: string;
  /** Missing when the exchange did not give the date */
  reportedOn?: string;
  /** Missing until the statements of that quarter are in the feed */
  figures?: QuarterFigures;
  resultNews: NewsItem[];
  commentaryNews: NewsItem[];
}

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/** First words that many companies share, so one more word is needed to tell them apart. */
const SHARED =
  /^(state|bank|indian|india|hindustan|bharat|tata|adani|bajaj|hdfc|icici|sbi|national|united|union|power|oil|general|max|coal|new|jio|shriram|l&t|ultra|sun|dr|tech|asian|jsw|apollo|mahindra|godrej|torrent|jindal|hero|aditya|life|vedanta|muthoot|piramal)$/i;

/** What the press calls some companies, and the namesakes to leave out. */
const PRESS: Record<string, { also?: string; not?: RegExp }> = {
  RELIANCE: { also: "RIL", not: /Reliance (Power|Infra|Communications|Capital|Home)/i },
  SBIN: { also: "SBI", not: /SBI (Life|Cards?|Funds|Mutual|MF|Securities|Research|General)/i },
  LT: { also: "L&T", not: /L&T (Finance|Tech|Semiconductor|Metro|Realty)/i },
  ITC: { not: /ITC (Holdings|Infotech|Hotels)|GST.*\bITC\b|\bITC\b.*GST/i },
  LICI: { also: "LIC", not: /LIC (Housing|Mutual|MF)/i },
  HINDUNILVR: { also: "HUL" },
  BHARTIARTL: { also: "Airtel", not: /Airtel (Africa|Payments)/i },
  KOTAKBANK: { also: "Kotak Bank", not: /Kotak (Neo|Securities|Institutional|Equities|Mutual|MF)/i },
  AXISBANK: { also: "Axis Bank", not: /Axis (Securities|Capital|Mutual|MF|Direct)/i },
  HINDPETRO: { also: "HPCL" },
  IOC: { also: "IndianOil" },
  ETERNAL: { also: "Zomato" },
  DMART: { also: "DMart" },
  MOTHERSON: { also: "Motherson" },
};

/** Written before the results, so it can only guess at them. */
const BEFORE = /\bpreview\b|\bahead of\b|what to expect|to watch|seen (rising|falling|growing)|likely to|expected to|\bmay (rise|fall|top|post|report|grow)|when (and where|will)|\bdate\b.*\btime\b|sets? .* (meet|call)\b/i;

/** Someone from the company speaks, or the story is about what the company plans. */
const SPOKEN = /\b(says?|said|tells?|CEO|CFO|MD|chairman|management|guidance|outlook|expects?|targets|sees|eyes|aims?|plans?|confident|cautious|optimistic|earnings call|concall|conference call|transcript|takeaways|interview|commentary)\b/i;

/** What a broker thinks is not what the company said. */
const BROKER = /\b(brokerages?|brokers?|analysts?|Nomura|Jefferies|Goldman|Morgan Stanley|JP ?Morgan|CLSA|Macquarie|UBS|Citi|HSBC|Bernstein|Nuvama|Motilal|Emkay|Prabhudas|Sharekhan|target (price|of)|price target|(buy|sell|hold|neutral|overweight|underweight|outperform|reduce) (rating|call)|should you)\b/i;

const plain = (s: string) => s.replace(/[\u2018\u2019]/g, "'").toLowerCase();
const exact = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** The search is loose, so keep only headlines that name the company. The outlet at the end does not count. */
function names(company: string, symbol: string): (n: NewsItem) => boolean {
  const words = company.replace(/^the\s+/i, "").split(/\s+/);
  const shared = SHARED.test(words[0] ?? "");
  const key = words.slice(0, !shared ? 1 : /^(&|and|of)$/i.test(words[1] ?? "") ? 3 : 2).join(" ");
  const short = shortName(symbol, company);
  const press = PRESS[symbol];
  const all = [key, press?.also, SHARED.test(short) ? "" : short, symbol.length > 2 ? symbol : ""].filter((w): w is string => !!w);
  const any = new RegExp(`(^|[^a-z0-9&])(${all.map((w) => exact(plain(w))).join("|")})(?![a-z0-9&]|-led)`);
  return (n) => {
    const title = n.title.replace(/ - [^-]+$/, "");
    return any.test(plain(press?.not ? title.replace(press.not, " ") : title));
  };
}

/**
 * Between two seasons a plain search finds the coming date and not the
 * figures, so the days around the last results are searched. The day itself
 * counts from the evening, when most companies have reported.
 */
export async function resultsNews(symbol: string): Promise<ResultsNews> {
  const feed = await getFundamentals(symbol).then((f) => f.name, () => undefined);
  const company = companyName(symbol, feed);
  const dates = await nseResultsDates(symbol, 2).catch(() => [] as Date[]);
  const day = dates.find((d) => Date.now() - d.getTime() > 7 * HOUR)?.getTime();
  const about = names(company, symbol);
  const also = PRESS[symbol]?.also;
  const who = also ? `("${company}" OR "${also}")` : company;
  const find = (topic: string) =>
    (day ? newsBetween(`${who} ${topic}`, day - DAY, day + 14 * DAY) : getNews(`${company} ${topic}`))
      .then((all) => all.filter(about))
      .catch(() => [] as NewsItem[]);
  const [quarter, results, talk] = await Promise.all([
    latestQuarter(symbol).catch(() => undefined),
    find("results net profit revenue"),
    find("(CEO OR CFO OR MD OR chairman OR management) (says OR expects OR guidance OR outlook)"),
  ]);
  const known = results.filter((n) => !BEFORE.test(n.title));
  const resultNews = (known.length >= 3 ? known : results).slice(0, 6);
  const shown = new Set(resultNews.map((n) => n.id));
  const age = quarter ? (day ?? Date.now()) - Date.parse(quarter.end) : -1;
  const spoken = talk.filter((n) => !shown.has(n.id) && SPOKEN.test(n.title) && !BEFORE.test(n.title) && !BROKER.test(n.title));
  return {
    symbol,
    company,
    reportedOn: day ? new Date(day).toISOString() : undefined,
    figures: age > 0 && age < (day ? 75 : 200) * DAY ? quarter : undefined,
    resultNews,
    commentaryNews: spoken.slice(0, 6),
  };
}
