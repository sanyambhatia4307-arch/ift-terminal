"use client";

import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { Skeleton, SkeletonRows } from "@/components/ui/skeleton";
import { useAnalysis } from "@/hooks/queries";
import { fmtAgo } from "@/lib/format";
import { r1 } from "@/lib/horizon";
import type { PillarScore } from "@/lib/analysis/engine";

/** Every bar reads the same way: longer is better. Risk is shown as its opposite. */
function asPart(p: PillarScore) {
  const risk = p.key === "risk";
  return {
    key: p.key,
    name: risk ? "Safety" : p.name,
    score: risk ? 100 - p.score : p.score,
    weight: Math.round(p.weight * 100),
    available: p.available,
    good: risk ? p.cautions : p.drivers,
    bad: risk ? p.drivers : p.cautions,
    note: risk ? `Safety is 100 minus the risk score, which is ${p.score}.` : null,
  };
}

function Part({ p }: { p: ReturnType<typeof asPart> }) {
  return (
    <details className="part">
      <summary>
        <b>{p.name}</b>
        <span className="cap">{p.weight}% weight</span>
        <i>
          <i style={{ width: `${r1(p.score)}%` }} />
        </i>
        <span>{p.score}</span>
        <Icon name="chevron" size={18} />
      </summary>
      <ul>
        {p.good.map((t) => (
          <li key={t}>
            <Icon name="plus" size={14} />
            <span className="sr-only">For: </span>
            {t}
          </li>
        ))}
        {p.bad.map((t) => (
          <li key={t}>
            <Icon name="minus" size={14} />
            <span className="sr-only">Against: </span>
            {t}
          </li>
        ))}
        {p.note && <li>{p.note}</li>}
      </ul>
    </details>
  );
}

/** Too little history is one thing, a failed request another. */
export const noScore = (error: Error | null) =>
  error?.message.startsWith("Insufficient")
    ? "There is no score yet. It needs at least 30 days of prices."
    : "The score did not load. Reload the page to try again.";

export function Score({ symbol }: { symbol: string }) {
  const { data: a, isLoading, error } = useAnalysis(symbol);

  if (isLoading) {
    return (
      <section className="row stop" id="score" style={{ marginTop: 44 }}>
        <div className="c5">
          <h2 className="sr-only">Score</h2>
          <Skeleton className="h-[134px] w-[230px]" />
          <Skeleton className="mt-6 h-7 w-3/4" />
          <Skeleton className="mt-4 h-24 w-full" />
        </div>
        <div className="c7">
          <SkeletonRows rows={7} height={46} />
        </div>
      </section>
    );
  }
  if (!a) {
    return (
      <section className="row stop" id="score" style={{ marginTop: 44 }}>
        <div className="c12">
          <h2>Score</h2>
          <p className="hint mt-3">{noScore(error)}</p>
        </div>
      </section>
    );
  }

  const parts = a.pillars.map(asPart);
  const used = parts.filter((p) => p.available);
  const byAi = a.narrativeSource === "ai";
  return (
    <section className="row stop" id="score" style={{ marginTop: 44 }}>
      <div className="c5">
        <h2 className="sr-only">Score</h2>
        <p className="score">{a.overallScore}</p>
        <p className="of">
          out of 100. {a.stance}, with {a.confidence} confidence.
        </p>
        <p className="read">{a.narrative}</p>
        <p className="cap mt-4">
          {byAi
            ? "Written by an AI model from the price indicators, a few company figures and recent headlines"
            : "Put together by rule from the numbers on this page"}
          , {fmtAgo(a.generatedAt)}. Not investment advice.
        </p>
      </div>
      <div className="c7">
        <div className="hd" style={{ marginBottom: 10 }}>
          <h3>What makes up the score</h3>
          <Link href="/methodology#score">How it works</Link>
        </div>
        {used.map((p) => (
          <Part key={p.key} p={p} />
        ))}
        {used.length < parts.length && (
          <p className="hint mt-3">
            {used.length} of {parts.length} parts could be scored. The others need company accounts or analyst coverage.
          </p>
        )}
      </div>
      <div className="c12">
        <div className="row near pair">
          <div className="c5">
            <h3>Reasons for</h3>
            <ul className="plain mt-2">
              {a.drivers.length ? a.drivers.map((t) => <li key={t}>{t}</li>) : <li>Nothing stands out right now.</li>}
            </ul>
          </div>
          <div className="c7">
            <h3>Things to watch</h3>
            <ul className="plain mt-2">
              {a.risks.length ? a.risks.map((t) => <li key={t}>{t}</li>) : <li>No major warnings right now.</li>}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
