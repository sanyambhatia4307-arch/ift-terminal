"use client";

import { useQuery } from "@tanstack/react-query";
import { Change } from "@/components/ui/change";
import { Skeleton } from "@/components/ui/skeleton";
import { get } from "@/hooks/queries";
import { direction, fmt, fmtDate, fmtMonth, fmtPct, fmtYear } from "@/lib/format";
import { r1 } from "@/lib/horizon";
import type { ReactionsResult } from "@/lib/analysis/reactions";

function useReactions(symbol: string) {
  return useQuery({
    queryKey: ["reactions", symbol],
    queryFn: () => get<ReactionsResult>(`/api/reactions/${encodeURIComponent(symbol)}`),
    staleTime: 12 * 60 * 60 * 1000,
    retry: 0,
  });
}

/** How the price moved across each of the last results, and how earnings compared with estimates. */
export function ReactionStrip({ symbol }: { symbol: string }) {
  const { data, isLoading } = useReactions(symbol);
  if (isLoading) return <Skeleton className="h-40 w-full" />;
  if (!data?.reactions.length) return null;

  const n = data.reactions.length;
  const max = Math.max(1, ...data.reactions.map((r) => Math.abs(r.reactionPct)));
  const rose = data.reactions.filter((r) => r.reactionPct > 0).length;
  const s = data.stats;

  return (
    <div>
      <h3>After each set of results</h3>
      {s && (
        <p className="hint mt-2">
          The price rose {rose} of {n} times. The usual move was {fmt(s.avgAbsPct, 1)}% either way, from{" "}
          {fmtPct(s.worstPct, true, 1)} at worst to {fmtPct(s.bestPct, true, 1)} at best.
        </p>
      )}
      <div className="react" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 72px))` }}>
        {[...data.reactions].reverse().map((r, i) => {
          const d = direction(r.reactionPct);
          const size = `${r1((Math.abs(r.reactionPct) / max) * 50)}%`;
          return (
            <div key={`${r.date}-${i}`} title={`${fmtDate(r.date)}: from ${fmt(r.prevClose)} to ${fmt(r.postClose)}`}>
              <span className={d}>{fmtPct(r.reactionPct, true, 1)}</span>
              <i>
                <i className={d} style={r.reactionPct >= 0 ? { bottom: "50%", height: size } : { top: "50%", height: size }} />
              </i>
              <span className="cap">
                {fmtMonth(r.date)} {fmtYear(r.date).slice(2)}
              </span>
            </div>
          );
        })}
      </div>
      {data.surprises.length > 0 && (
        <table className="t keep dense mt-6" style={{ maxWidth: 560 }}>
          <thead>
            <tr>
              <th scope="col">Quarter ending</th>
              <th scope="col" className="max-[820px]:whitespace-normal">Earnings per share</th>
              <th scope="col">Expected</th>
              <th scope="col">Difference</th>
            </tr>
          </thead>
          <tbody>
            {data.surprises.slice(0, 4).map((q, i) => (
              <tr key={`${q.quarter}-${i}`}>
                <td>
                  {fmtMonth(q.quarter)} {fmtYear(q.quarter)}
                </td>
                <td>{fmt(q.epsActual ?? undefined)}</td>
                <td>{fmt(q.epsEstimate ?? undefined)}</td>
                <td>
                  <Change value={q.surprisePercent} digits={1} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
