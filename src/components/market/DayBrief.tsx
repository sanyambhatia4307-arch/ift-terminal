"use client";

import { changeWords } from "@/components/ui/change";
import { Skeleton } from "@/components/ui/skeleton";
import { useIndices, useMovers, usePulse } from "@/hooks/queries";
import { fmt } from "@/lib/format";
import { sectorIndexLabel } from "@/lib/names";
import type { IndexQuote } from "@/types/market";

/** One or two sentences on which sectors moved, from the numbers alone. */
export function sectorSentence(sectors: IndexQuote[]): string {
  if (sectors.length < 2) return "";
  const s = sectors.slice().sort((a, b) => b.changePercent - a.changePercent);
  const best = s[0];
  const worst = s[s.length - 1];
  const name = (q: IndexQuote) => sectorIndexLabel(q.symbol);
  const by = (q: IndexQuote) => changeWords(q.changePercent);
  if (worst.changePercent > 0) return `Every sector rose. ${name(best)} led, ${by(best)}, and ${name(worst)} rose least, ${by(worst)}.`;
  if (best.changePercent < 0) return `Every sector fell. ${name(worst)} fell the most, ${by(worst)}, and ${name(best)} held up best, ${by(best)}.`;
  return `${name(best)} led the day, ${by(best)}. ${name(worst)} fell the most, ${by(worst)}.`;
}

/** What happened today in words, next to the three numbers behind it. */
export function DayBrief() {
  const { data: indices } = useIndices();
  const { data: movers } = useMovers();
  const { data: pulse } = usePulse();

  const nifty = indices?.headline.find((i) => i.symbol === "NIFTY 50");
  const up = movers?.advances ?? nifty?.advances;
  const down = movers?.declines ?? nifty?.declines ?? 0;
  const same = movers?.unchanged ?? nifty?.unchanged ?? 0;
  const total = (up ?? 0) + down + same;
  const vixIndex = indices?.headline.find((i) => i.symbol === "INDIA VIX");
  const vix = vixIndex ? { last: vixIndex.last, changePercent: vixIndex.changePercent } : pulse?.vix;
  const fii = pulse?.flows?.find((f) => f.category.startsWith("FII"));
  const dii = pulse?.flows?.find((f) => f.category === "DII");
  const flowDay = fii?.date.replace(/-\d{4}$/, "").replace("-", " ");

  const brief = [
    indices ? sectorSentence(indices.sectors) : "",
    up !== undefined && total ? `${up} of the ${total} stocks rose.` : "",
    pulse?.summary ?? "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="row first">
      <div className="c6">
        {brief ? (
          <p className="brief">{brief}</p>
        ) : (
          <div aria-hidden className="space-y-3">
            <Skeleton className="h-7 w-[92%]" />
            <Skeleton className="h-7 w-[84%]" />
            <Skeleton className="h-7 w-[60%]" />
          </div>
        )}
      </div>
      <dl className="facts c6">
        {up !== undefined && total > 0 && (
          <>
            <dt>
              {up} of {total}
            </dt>
            <dd>
              <b>stocks in the Nifty 50 rose.</b> {down} fell and {same} did not change.
              <div className="share" aria-hidden>
                <i style={{ flex: up, background: "var(--up)" }} />
                <i style={{ flex: same, background: "var(--field)" }} />
                <i style={{ flex: down, background: "var(--down)" }} />
              </div>
            </dd>
          </>
        )}
        {fii ? (
          <>
            <dt>₹{fmt(Math.abs(fii.netValue), 0)} cr</dt>
            <dd>
              <b>{fii.netValue < 0 ? "sold" : "bought"} by foreign funds</b> on {flowDay}, more than they{" "}
              {fii.netValue < 0 ? "bought" : "sold"}.
              {dii && (
                <>
                  {" "}
                  Domestic funds {dii.netValue < 0 ? "sold" : "bought"}{" "}
                  <span className="whitespace-nowrap">₹{fmt(Math.abs(dii.netValue), 0)} cr</span> more than they{" "}
                  {dii.netValue < 0 ? "bought" : "sold"}.
                </>
              )}
            </dd>
          </>
        ) : (
          nifty?.yearHigh &&
          nifty.yearHigh > 0 && (
            <>
              <dt>{fmt(Math.max(0, (1 - nifty.last / nifty.yearHigh) * 100), 1)}%</dt>
              <dd>
                <b>below its 52 week high.</b> The Nifty 50 reached {fmt(nifty.yearHigh)} in the last year.
                {nifty.yearLow ? ` Its low was ${fmt(nifty.yearLow)}.` : ""}
              </dd>
            </>
          )
        )}
        {vix && (
          <>
            <dt>{fmt(vix.last)}</dt>
            <dd>
              <b>on India VIX,</b> {changeWords(vix.changePercent)}. It measures how much movement traders expect.
            </dd>
          </>
        )}
      </dl>
    </div>
  );
}
