"use client";

import { HorizonLine, TODAY_GEO } from "@/components/horizon/HorizonLine";
import { changeWords } from "@/components/ui/change";
import { Tri } from "@/components/ui/icon";
import { useChart, useIndices } from "@/hooks/queries";
import { direction, fmt, fmtChange } from "@/lib/format";

/** The Nifty 50 today: the number, the move and the day as a horizon. */
export function TodayHero() {
  const { data: indices, isError } = useIndices();
  const { data: chart } = useChart("NIFTY 50", "1d", "5m");
  const nifty = indices?.headline.find((i) => i.symbol === "NIFTY 50");
  const candles = chart?.candles ?? [];
  const last = nifty?.last ?? candles[candles.length - 1]?.close;
  const prev = nifty?.previousClose ?? chart?.previousClose;
  const change = nifty?.change ?? (last !== undefined && prev ? last - prev : undefined);
  const pct = nifty?.changePercent ?? (last !== undefined && prev ? (last / prev - 1) * 100 : undefined);

  return (
    <section className="sky sky-today" aria-label="Nifty 50 today">
      <div className="wrap say">
        <h1>Nifty 50</h1>
        {last !== undefined ? (
          <>
            <p className="big">{fmt(last)}</p>
            <p className="move">
              <span className={direction(pct)}>
                <Tri value={pct} size={11} />
                {fmtChange(change)}
              </span>
              , {changeWords(pct)} since the previous close
            </p>
          </>
        ) : isError ? (
          <p className="move mt-4 max-w-[34em]">
            Prices are not loading right now. The page tries again on its own every 30 seconds.
          </p>
        ) : (
          <>
            <p className="big" aria-label="Loading">
              <span className="wait h-[.8em] w-[4.4em] max-w-full" />
            </p>
            <p className="move">
              <span className="wait h-[1.3em] w-[15em] max-w-full" />
            </p>
          </>
        )}
      </div>
      <HorizonLine
        candles={candles}
        prev={prev}
        geo={TODAY_GEO}
        session
        hours
        lowLabel
        prevLabel="Previous close"
        label="Nifty 50 through the day"
      />
    </section>
  );
}
