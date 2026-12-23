import { handle } from "@/lib/api-route";
import { generateEarningsBrief, type EarningsBriefSummary } from "@/lib/analysis/llm";
import { cached } from "@/lib/cache";
import { resultsNews, type ResultsNews } from "@/lib/results-news";
import type { NewsItem } from "@/types/market";

export const dynamic = "force-dynamic";

export interface EarningsBrief extends ResultsNews {
  summary: EarningsBriefSummary | null;
}

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;

/** The search covers the two weeks after the results. Once those have passed, little changes until the next ones. */
const keepFor = (r: ResultsNews) =>
  r.resultNews.length && r.reportedOn && Date.now() - Date.parse(r.reportedOn) > 15 * DAY ? 180 * MINUTE : 30 * MINUTE;

/** The figures and headlines come at once with ?part=news. The summary can take the AI model half a minute. */
export function GET(req: Request) {
  return handle(async (): Promise<EarningsBrief> => {
    const sp = new URL(req.url).searchParams;
    const symbol = (sp.get("symbol") ?? "").trim().toUpperCase();
    if (!symbol) throw new Error("symbol required");

    const found = () => cached(`results-news:v8:${symbol}`, keepFor, () => resultsNews(symbol));
    if (sp.get("part") === "news") return { ...(await found()), summary: null };
    // The free models are often busy, so a missing summary is asked for again soon.
    return cached(`earnings-brief:v12:${symbol}`, (b) => (b.summary ? keepFor(b) : 5 * MINUTE), async () => {
      const c = await found();
      const titles = (list: NewsItem[]) => list.map((n) => n.title);
      return { ...c, summary: await generateEarningsBrief(c.company, titles(c.resultNews), titles(c.commentaryNews), c.reportedOn) };
    });
  });
}
