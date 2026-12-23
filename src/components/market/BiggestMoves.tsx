"use client";

import Link from "next/link";
import { stockHref } from "@/components/ui/link-row";
import { Section } from "@/components/ui/section";
import { SkeletonRows } from "@/components/ui/skeleton";
import { useMovers } from "@/hooks/queries";
import { direction, fmtPct } from "@/lib/format";
import { r1 } from "@/lib/horizon";
import { companyName, indexLabel } from "@/lib/names";
import type { Mover } from "@/types/market";

/** Winners and losers around one centre line, so the size of each move is a length. */
export function BiggestMoves({ count = 6 }: { count?: number }) {
  const { data, isLoading } = useMovers();
  const up = (data?.gainers ?? []).filter((m) => m.changePercent > 0).slice(0, count);
  const down = (data?.losers ?? []).filter((m) => m.changePercent < 0).slice(0, count);
  const max = Math.max(0.01, ...[...up, ...down].map((m) => Math.abs(m.changePercent)));

  const row = (m: Mover) => {
    const name = companyName(m.symbol, m.name);
    const bar = (
      <span className={`bar ${m.changePercent < 0 ? "neg" : ""} ${direction(m.changePercent)}`}>
        <i style={{ width: `${r1((Math.abs(m.changePercent) / max) * 62)}%` }} />
        {fmtPct(m.changePercent)}
      </span>
    );
    return (
      <Link key={m.symbol} href={stockHref(m.symbol)} prefetch={false} aria-label={`${name}, ${fmtPct(m.changePercent)}`}>
        {m.changePercent > 0 ? (
          <>
            <span className="r">{name}</span>
            {bar}
          </>
        ) : (
          <>
            {bar}
            <span className="l">{name}</span>
          </>
        )}
      </Link>
    );
  };

  return (
    <Section title="Biggest moves" right={<span className="cap">{data ? indexLabel(data.index) : ""}</span>}>
      {isLoading ? (
        <SkeletonRows rows={count * 2} height={33} />
      ) : up.length + down.length === 0 ? (
        <p className="hint">No moves to show yet. This list fills once trading starts.</p>
      ) : (
        <div className="axis">
          {up.map(row)}
          {down.slice().reverse().map(row)}
        </div>
      )}
    </Section>
  );
}
