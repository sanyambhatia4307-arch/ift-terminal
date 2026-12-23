"use client";

import { useQuery } from "@tanstack/react-query";
import { ReactionStrip } from "@/components/earnings/ReactionStrip";
import { NewsItems } from "@/components/market/NewsList";
import { Skeleton } from "@/components/ui/skeleton";
import { get } from "@/hooks/queries";
import type { EarningsBrief } from "@/app/api/earnings-brief/route";
import type { NewsItem } from "@/types/market";

function useEarningsBrief(symbol: string) {
  return useQuery({
    queryKey: ["earnings-brief", symbol],
    queryFn: () => get<EarningsBrief>(`/api/earnings-brief?symbol=${encodeURIComponent(symbol)}`),
    staleTime: 30 * 60 * 1000,
    retry: 0,
  });
}

/** The summary's sentence, when there is one, and the headlines behind it. */
function Coverage({ text, items, count }: { text?: string; items: NewsItem[]; count: number }) {
  if (!items.length) return <p className="hint mt-2">{text || "No recent headlines."}</p>;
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
 * The last results in words, then what the price did. The summary comes from an
 * AI model reading headlines, so the headlines are always shown next to it.
 */
export function ResultsBrief({ symbol, count = 4 }: { symbol: string; count?: number }) {
  const { data, isLoading } = useEarningsBrief(symbol);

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
          <div className="grid gap-x-12 gap-y-9 md:grid-cols-2">
            <div className="min-w-0">
              <h3>The numbers</h3>
              <Coverage text={s?.financials} items={data.resultNews} count={count} />
            </div>
            <div className="min-w-0">
              <h3>What management said</h3>
              <Coverage text={s?.managementCommentary} items={data.commentaryNews} count={count} />
            </div>
          </div>
          {s?.discussions && (
            <div className="mt-8 max-w-[72ch]">
              <h3>What was discussed</h3>
              <p className="hint mt-2">{s.discussions}</p>
            </div>
          )}
          <p className="cap mt-6">
            {s
              ? "Summarised by an AI model from the headlines shown. Check the company's filing before relying on it."
              : "The AI summary is off right now, so these are the headlines on their own."}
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
