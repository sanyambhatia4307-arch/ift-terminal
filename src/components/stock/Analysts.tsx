"use client";

import { Change } from "@/components/ui/change";
import { Section } from "@/components/ui/section";
import { Skeleton } from "@/components/ui/skeleton";
import { useEstimates, useFundamentals, useQuote } from "@/hooks/queries";
import { fmt, fmtInr } from "@/lib/format";
import { r1 } from "@/lib/horizon";
import { RATINGS } from "@/lib/names";
import type { EstimatePeriod } from "@/types/market";

/** Price and average target against the 52 week range. The scale stretches when the target lies outside it. */
function Gauge({ last, target, low, high }: { last: number; target: number; low: number; high: number }) {
  const from = Math.min(low, last, target);
  const to = Math.max(high, last, target);
  const at = (v: number) => r1(((v - from) / (to - from || 1)) * 100);
  const p = at(last);
  const t = at(target);
  const side = (x: number) => (x > 55 ? { right: `${r1(100 - x)}%` } : { left: `${x}%` });
  // When the two marks are close, the target label moves up a line.
  const close = (p > 55) === (t > 55) || Math.abs(p - t) < 45;
  return (
    <div
      className="gauge"
      role="img"
      aria-label={`Price ${fmt(last)} and average target ${fmt(target)}, against the 52 week range from ${fmt(low)} to ${fmt(high)}`}
    >
      <u style={{ left: `${at(low)}%`, right: `${r1(100 - at(high))}%` }} />
      <i style={{ left: `${p}%` }} />
      <i style={{ left: `${t}%` }} />
      <span style={{ ...side(p), top: 12 }}>
        Price <b>{fmt(last)}</b>
      </span>
      <span style={{ ...side(t), top: close ? -8 : 12 }}>
        Average target <b>{fmt(target)}</b>
      </span>
      <span style={{ left: `min(${at(low)}%, 100% - 290px)`, top: 66 }}>52 week low {fmt(low)}</span>
      <span style={{ right: `calc(100% - max(${at(high)}%, ${at(low)}% + 290px))`, top: 66 }}>52 week high {fmt(high)}</span>
    </div>
  );
}

export function Analysts({ symbol }: { symbol: string }) {
  const { data: f, isLoading, isError } = useFundamentals(symbol);
  const { data: q } = useQuote(symbol);
  const { data: e } = useEstimates(symbol);
  const call = f?.recommendationKey ? RATINGS[f.recommendationKey] : undefined;
  const target = f?.targetMeanPrice;
  const last = q?.last;
  const gap = target && last ? (target / last - 1) * 100 : undefined;
  const periods = [e?.current, e?.next].filter((p): p is EstimatePeriod => p?.eps != null);
  const n = f?.numberOfAnalysts;
  const who = n ? `${n} ${n === 1 ? "analyst" : "analysts"}` : "analysts";

  return (
    <Section title="Analysts" id="analysts" className="c7 stop">
      {isLoading ? (
        <>
          <Skeleton className="h-12 w-56" />
          <Skeleton className="mt-6 h-24 w-full" />
        </>
      ) : !call && !target && !periods.length ? (
        <p className="hint">
          {isError || f?.partial
            ? "Yahoo Finance is not giving out analyst figures right now. The app asks again on its own, so look back later."
            : "No analyst in our feed covers this company."}
        </p>
      ) : (
        <>
          {call && <p className="call">{call}</p>}
          <p className="hint">
            {call ? `${n === 1 ? "The" : "The average"} view of ${who}. ` : ""}
            {gap !== undefined &&
              `${call ? (n === 1 ? "The target" : "Their average target") : `${n === 1 ? "The" : "The average"} target of ${who}`} is ${fmt(Math.abs(gap), 1)}% ${gap >= 0 ? "above" : "below"} today's price.`}
          </p>
          {target && last && q?.yearLow !== undefined && q.yearHigh !== undefined && (
            <Gauge last={last} target={target} low={q.yearLow} high={q.yearHigh} />
          )}
          {periods.length > 0 && (
            <div className="scrollx">
              <table className="t keep mt-4">
                <thead>
                  <tr>
                    <th scope="col">Earnings estimate</th>
                    <th scope="col">Per share</th>
                    <th scope="col">Growth</th>
                    <th scope="col">Raised</th>
                    <th scope="col">Cut</th>
                    <th scope="col">Analysts</th>
                  </tr>
                </thead>
                <tbody>
                  {periods.map((p) => (
                    <tr key={p.label}>
                      <td>
                        <span className="nm">{p.label}</span>
                      </td>
                      <td>{fmtInr(p.eps)}</td>
                      <td>
                        <Change value={p.growth != null ? p.growth * 100 : undefined} digits={1} />
                      </td>
                      <td>{p.up30 ?? "n/a"}</td>
                      <td>{p.down30 ?? "n/a"}</td>
                      <td>{p.analysts ?? "n/a"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {periods.length > 0 && <p className="cap mt-3">Raised and cut count the changes made in the last 30 days.</p>}
        </>
      )}
    </Section>
  );
}
