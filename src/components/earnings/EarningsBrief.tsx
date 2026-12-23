"use client";

import { useQuery } from "@tanstack/react-query";
import { ReactionStrip } from "@/components/earnings/ReactionStrip";
import { NewsItems } from "@/components/market/NewsList";
import { Skeleton } from "@/components/ui/skeleton";
import { get } from "@/hooks/queries";
import { fmt, fmtDate, fmtMoney } from "@/lib/format";
import type { EarningsBrief } from "@/app/api/earnings-brief/route";
import type { NewsItem, QuarterFigures } from "@/types/market";

/** The headlines arrive within a second or two. The summary can take half a minute, so it follows. */
function useEarningsBrief(symbol: string) {
  const ask = (part: "news" | "all") => ({
    queryKey: ["earnings-brief", symbol, part],
    queryFn: () => get<EarningsBrief>(`/api/earnings-brief?symbol=${encodeURIComponent(symbol)}${part === "news" ? "&part=news" : ""}`),
    staleTime: 30 * 60 * 1000,
    retry: 0,
  });
  const news = useQuery(ask("news"));
  const all = useQuery(ask("all"));
  return { data: all.data ?? news.data, isLoading: news.isLoading && all.isLoading, writing: all.isLoading };
}

const MONTHS = ["January to March", "April to June", "July to September", "October to December"];

/** What the company earned in the quarter, in words, next to the same months a year before. */
function figuresInWords(q: QuarterFigures): string {
  const money = (n: number) => fmtMoney(Math.abs(n), q.currency);
  const months = `${MONTHS[Math.floor((Number(q.end.slice(5, 7)) - 1) / 3)]} ${q.end.slice(0, 4)}`;
  const against = (now: number, before: number | undefined) => {
    if (!before || before < 0) return "";
    const pct = (now / before - 1) * 100;
    return Math.abs(pct) < 0.05 ? ", the same as" : `, ${pct > 0 ? "up" : "down"} ${fmt(Math.abs(pct), 1)}% on`;
  };
  const { now, before } = q.profit;
  const profit =
    now < 0
      ? `It lost ${money(now)} in ${months}${before === undefined ? "" : `, after a ${before < 0 ? "loss" : "profit"} of ${money(before)} a year before`}.`
      : before !== undefined && before < 0
        ? `Net profit was ${money(now)} in ${months}, after a loss of ${money(before)} a year before.`
        : `Net profit was ${money(now)} in ${months}${against(now, before) && `${against(now, before)} a year before`}.`;
  if (!q.revenue) return profit;
  const change = against(q.revenue.now, q.revenue.before);
  return `${profit} Revenue was ${money(q.revenue.now)}${change && (change.endsWith("on") ? change.slice(0, -3) : `${change} a year before`)}.`;
}

/** A sentence, when there is one, and the headlines that go with it. */
function Coverage({ text, items, count }: { text?: string; items: NewsItem[]; count: number }) {
  if (!items.length) return <p className="hint mt-2">{text || "No headlines were found."}</p>;
  return (
    <>
      {text && <p className="hint mt-2">{text}</p>}
      <div className="small-news mt-2">
        <NewsItems items={items.slice(0, count)} lead={false} />
      </div>
    </>
  );
}

/**
 * The last results in words, then what the price did. Profit and revenue come
 * from the statements. The rest is an AI model's summary of the headlines, so
 * those are always shown next to it.
 */
export function ResultsBrief({ symbol, count = 4 }: { symbol: string; count?: number }) {
  const { data, isLoading, writing } = useEarningsBrief(symbol);

  if (isLoading) {
    return (
      <div className="grid gap-8 md:grid-cols-2">
        <Skeleton className="h-52 w-full" />
        <Skeleton className="h-52 w-full" />
      </div>
    );
  }
  const s = data?.summary;
  return (
    <div>
      {data ? (
        <>
          {data.reportedOn && <p className="hint mb-6">Reported on {fmtDate(data.reportedOn)}.</p>}
          <div className="grid gap-x-12 gap-y-9 md:grid-cols-2">
            <div className="min-w-0">
              <h3>The numbers</h3>
              <Coverage text={data.figures && figuresInWords(data.figures)} items={data.resultNews} count={count} />
            </div>
            <div className="min-w-0">
              <h3>What management said</h3>
              <Coverage text={s?.managementCommentary} items={data.commentaryNews} count={count} />
            </div>
          </div>
          {s?.otherPoints && (
            <div className="mt-8 max-w-[72ch]">
              <h3>Other points</h3>
              <p className="hint mt-2">{s.otherPoints}</p>
            </div>
          )}
          <p className="cap mt-6 max-w-[88ch]">
            {data.figures &&
              `Profit and revenue are for the whole group${data.figures.currency === "INR" ? "" : ", in the currency of its statements"}, while a headline may give the company on its own. `}
            {s
              ? `The ${data.figures ? "other text" : "text"} is an AI model's summary of the headlines shown, so check the company's filing before relying on it.`
              : writing
                ? "An AI model is reading these headlines. Its summary can take up to half a minute."
                : "There is no AI summary right now, so these are the headlines on their own."}
          </p>
        </>
      ) : (
        <p className="hint">No coverage of the last results was found.</p>
      )}
      <div className="mt-9">
        <ReactionStrip symbol={symbol} />
      </div>
    </div>
  );
}
