"use client";

import Link from "next/link";
import { useState } from "react";
import { changeWords } from "@/components/ui/change";
import { Tri } from "@/components/ui/icon";
import { stockHref } from "@/components/ui/link-row";
import { Section } from "@/components/ui/section";
import { fmt } from "@/lib/format";
import type { StockQuote } from "@/types/market";
import { nameOf } from "./name";

/** A move worth a mention, and how close to a 52 week high or low counts as near. In percent. */
const BIG_MOVE = 3;
const NEAR = 3;
const SHOWN = 6;

/** What is worth a look about one stock today, or nothing. */
function signal(q: StockQuote): string | null {
  const parts: string[] = [];
  if (Math.abs(q.changePercent) >= BIG_MOVE) parts.push(`${changeWords(q.changePercent)} on the day`);
  const below = q.yearHigh ? (1 - q.last / q.yearHigh) * 100 : undefined;
  const above = q.yearLow ? (q.last / q.yearLow - 1) * 100 : undefined;
  if (below !== undefined && below <= NEAR) {
    parts.push(below < 0.05 ? "at its 52 week high" : `${fmt(below, 1)}% below its 52 week high`);
  } else if (above !== undefined && above <= NEAR) {
    parts.push(above < 0.05 ? "at its 52 week low" : `${fmt(above, 1)}% above its 52 week low`);
  }
  return parts.length ? parts.join(", ") : null;
}

/** Big moves and prices near a yearly high or low, biggest move first. */
export function Signals({ quotes, className }: { quotes: StockQuote[]; className?: string }) {
  const [all, setAll] = useState(false);
  const found = quotes
    .flatMap((q) => {
      const text = signal(q);
      return text ? [{ q, text }] : [];
    })
    .sort((a, b) => Math.abs(b.q.changePercent) - Math.abs(a.q.changePercent));

  return (
    <Section title="Worth a look" className={className}>
      {found.length === 0 ? (
        <p className="hint">Nothing stands out. No stock here has moved {BIG_MOVE}% or is within {NEAR}% of its 52 week high or low.</p>
      ) : (
        <>
          <ul className="signs !-mt-2">
            {(all ? found : found.slice(0, SHOWN)).map(({ q, text }) => (
              <li key={q.symbol}>
                <span className={q.changePercent > 0 ? "up" : q.changePercent < 0 ? "down" : "flat"}>
                  <Tri value={q.changePercent} />
                </span>
                <b>
                  <Link className="hover:underline" href={stockHref(q.symbol)} prefetch={false}>
                    {nameOf(q.symbol, q.name)}
                  </Link>
                </b>
                <span className="cap">{text}</span>
              </li>
            ))}
          </ul>
          {found.length > SHOWN && !all && (
            <button type="button" className="more mt-2 min-h-11" onClick={() => setAll(true)}>
              Show all {found.length}
            </button>
          )}
        </>
      )}
    </Section>
  );
}
