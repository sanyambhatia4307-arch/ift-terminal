"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { DayChart } from "@/components/intraday/DayChart";
import { Levels } from "@/components/intraday/Levels";
import { OptionChain } from "@/components/intraday/OptionChain";
import { Plan } from "@/components/intraday/Plan";
import { PageHeader } from "@/components/shell/PageHeader";
import { changeWords } from "@/components/ui/change";
import { Tri } from "@/components/ui/icon";
import { Seg } from "@/components/ui/seg";
import { Skeleton, SkeletonRows } from "@/components/ui/skeleton";
import { get } from "@/hooks/queries";
import { TRADEABLE_INDICES, type IntradayAnalysis } from "@/lib/analysis/intraday-types";
import { direction, fmt, fmtDay, fmtTime } from "@/lib/format";

const NAMES: Record<string, string> = {
  NIFTY: "Nifty 50",
  BANKNIFTY: "Nifty Bank",
  FINNIFTY: "Nifty Financial",
  MIDCPNIFTY: "Midcap Select",
  SENSEX: "Sensex",
};
const OPTIONS = TRADEABLE_INDICES.map((i) => ({ value: i.key, label: NAMES[i.key] ?? i.label }));

const LEAN = {
  bullish: "The rules lean up.",
  bearish: "The rules lean down.",
  neutral: "The rules lean neither way.",
} as const;

export function IntradayView() {
  const [key, setKey] = useState("NIFTY");
  const { data: a, isError, refetch } = useQuery({
    queryKey: ["intraday", key],
    queryFn: () => get<IntradayAnalysis>(`/api/intraday/${encodeURIComponent(key)}`),
    refetchInterval: 60_000,
    staleTime: 30_000,
  });
  const index = TRADEABLE_INDICES.find((i) => i.key === key) ?? TRADEABLE_INDICES[0];
  const name = NAMES[key] ?? index.label;
  const failed = isError && !a;
  const bar = a?.candles[a.candles.length - 1];

  return (
    <>
      <PageHeader
        title={`Intraday, ${name}`}
        big={
          a ? (
            fmt(a.last)
          ) : failed ? undefined : (
            <span role="img" aria-label="Loading" className="wait h-[.8em] w-[4.4em] max-w-full" />
          )
        }
        move={
          a ? (
            <>
              <span className={direction(a.changePercent)}>
                <Tri value={a.changePercent} size={11} />
                {changeWords(a.changePercent)}
              </span>{" "}
              since the previous close. {LEAN[a.bias]}
            </>
          ) : failed ? (
            "Prices for this index are not loading right now."
          ) : (
            <span className="wait h-[1.3em] w-[18em] max-w-full" />
          )
        }
        subtitle={
          a && bar
            ? a.marketOpen
              ? `The market is open. The latest five minute bar began at ${fmtTime(bar.time)}. The page updates every minute.`
              : `The market is closed. This is the last price on ${fmtDay(bar.time)}, and the levels are for the next session.`
            : undefined
        }
        right={<Seg label="Index" options={OPTIONS} value={key} onChange={setKey} />}
        line={{ symbol: index.label, label: name, session: true }}
      />
      <div className="ground wrap">
        {a ? (
          <>
            <Plan a={a} />
            <DayChart a={a} name={name} />
            <Levels a={a} />
          </>
        ) : failed ? (
          <div className="none">
            <p>There is no plan for {name} without its five minute prices, and the price feed did not send them.</p>
            <button type="button" className="btn" onClick={() => refetch()}>
              Try again
            </button>
          </div>
        ) : (
          <>
            <div className="row first">
              <div className="c7">
                <Skeleton className="h-12 w-64" />
                <Skeleton className="mt-6 h-36 w-full max-w-[34em]" />
              </div>
              <div className="c5">
                <SkeletonRows rows={8} height={40} />
              </div>
            </div>
            <div className="row">
              <Skeleton className="c12 h-[440px]" />
            </div>
          </>
        )}
        <OptionChain symbol={key} name={name} />
      </div>
    </>
  );
}
