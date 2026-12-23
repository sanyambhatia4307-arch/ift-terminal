"use client";

import Link from "next/link";
import type { Stock } from "@/components/compare/use-compare";
import { noScore } from "@/components/stock/Score";
import { stockHref } from "@/components/ui/link-row";
import { Skeleton } from "@/components/ui/skeleton";
import type { PillarScore } from "@/lib/analysis/engine";

const PARTS: Array<[PillarScore["key"], string]> = [
  ["valuation", "Value"],
  ["growth", "Growth"],
  ["quality", "Quality"],
  ["momentum", "Momentum"],
  ["strength", "Financial strength"],
  ["sentiment", "Sentiment"],
  ["risk", "Safety"],
];

/** Risk is turned round, so more is better on every row. */
function partScore(s: Stock, key: PillarScore["key"]): number | null {
  const p = s.analysis.data?.pillars.find((x) => x.key === key);
  if (!p?.available) return null;
  return key === "risk" ? 100 - p.score : p.score;
}

const Dot = ({ colour, size = 9 }: { colour: string; size?: number }) => (
  <i aria-hidden className="inline-block flex-none" style={{ width: size, height: size, borderRadius: "50%", background: colour }} />
);

/** One scale from 0 to 100, one dot per stock, and a band from the lowest to the highest. */
function Scale({ marks }: { marks: Array<{ symbol: string; colour: string; score: number }> }) {
  const scores = marks.map((m) => m.score);
  const lo = Math.min(...scores);
  const hi = Math.max(...scores);
  return (
    <div className="mx-[7px] h-9" aria-hidden>
      <div className="relative h-full">
        <span className="absolute inset-x-0 top-1/2 h-px bg-[var(--axis)]" />
        {marks.length > 1 && (
          <span className="absolute top-1/2 h-[5px] -translate-y-1/2 bg-[var(--track)]" style={{ left: `${lo}%`, width: `${hi - lo}%` }} />
        )}
        {marks.map((m, i) => {
          // Dots that would cover each other sit one above the other.
          const near = marks.filter((o) => Math.abs(o.score - m.score) <= 2);
          const lift = (marks.slice(0, i).filter((o) => near.includes(o)).length - (near.length - 1) / 2) * 9;
          return (
            <span
              key={m.symbol}
              className="absolute h-[14px] w-[14px] -translate-x-1/2 -translate-y-1/2 border-2 border-[var(--ground)]"
              style={{ left: `${m.score}%`, top: `calc(50% + ${lift}px)`, borderRadius: "50%", background: m.colour }}
            />
          );
        })}
      </div>
    </div>
  );
}

const GRID = "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 md:grid-cols-[148px_minmax(0,1fr)_auto]";

export function ScoreRows({ stocks }: { stocks: Stock[] }) {
  const loading = stocks.some((s) => s.analysis.isLoading);
  const missing = stocks.filter((s) => !s.analysis.isLoading && !s.analysis.data);
  const cells = { gridTemplateColumns: `repeat(${stocks.length}, 46px)` };

  return (
    <div className="row">
      <section className="c4">
        <div className="hd">
          <h2>Score</h2>
          <Link href="/methodology#score">How it works</Link>
        </div>
        <p className="hint">The same score out of 100 as on each stock page. It is worked out from the seven parts shown here.</p>
        <ul className="mt-6 grid gap-5">
          {stocks.map((s) => {
            const a = s.analysis.data;
            return (
              <li key={s.symbol} className="grid grid-cols-[76px_minmax(0,1fr)] items-center gap-x-4">
                {s.analysis.isLoading ? (
                  <Skeleton className="h-11 w-16" />
                ) : (
                  <span className="text-[44px] leading-none tracking-[-.02em] [font-stretch:118%]">{a ? a.overallScore : "n/a"}</span>
                )}
                <span className="min-w-0">
                  <span className="flex items-center gap-2">
                    <Dot colour={s.colour} />
                    <Link className="nm truncate hover:underline" href={stockHref(s.symbol)} prefetch={false}>
                      {s.name}
                    </Link>
                  </span>
                  <span className="cap block">
                    {a ? `${a.stance}, with ${a.confidence} confidence` : s.analysis.isLoading ? "Working it out…" : "Not enough data for a score"}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="c8" aria-label="Parts of the score">
        <div className={GRID} aria-hidden>
          <h3 className="whitespace-nowrap">The seven parts</h3>
          <div className="cap mx-[7px] hidden justify-between md:flex">
            <span>0, weak</span>
            <span>50</span>
            <span>100, strong</span>
          </div>
          <div className="grid" style={cells} />
        </div>
        <ul className="mt-2">
          {PARTS.map(([key, name]) => {
            const all = stocks.map((s) => ({ symbol: s.symbol, short: s.short, colour: s.colour, score: partScore(s, key) }));
            return (
              <li key={key} className={`${GRID} py-1.5 md:py-1`}>
                <span className="nm">{name}</span>
                <div className="order-last col-span-2 md:order-none md:col-span-1">
                  <Scale marks={all.filter((m): m is typeof m & { score: number } => m.score !== null)} />
                </div>
                <div className="grid" style={cells}>
                  {all.map((m) => (
                    <span key={m.symbol} className="flex items-center justify-end gap-1.5">
                      <span className="sr-only">{m.short}: </span>
                      <Dot colour={m.colour} size={7} />
                      <span className="min-w-[22px] text-right font-medium">{m.score ?? (loading ? "…" : "n/a")}</span>
                    </span>
                  ))}
                </div>
              </li>
            );
          })}
        </ul>
        <p className="cap mt-4 max-w-[72ch]">
          Value asks if the price is low for what the company earns. Momentum follows the recent price. Sentiment reads the
          headlines. Safety is 100 minus the risk score, so more is better on every row. Not investment advice.
        </p>
        {missing.map((s) => (
          <p className="cap mt-2" key={s.symbol}>
            {s.name}: {noScore(s.analysis.error)}
          </p>
        ))}
      </section>
    </div>
  );
}
