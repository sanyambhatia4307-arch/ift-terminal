"use client";

import { Fragment } from "react";
import { Change } from "@/components/ui/change";
import { FlashValue } from "@/components/ui/flash";
import { LinkRow, NameCell, stockHref } from "@/components/ui/link-row";
import { RangeMark } from "@/components/ui/range-bar";
import { Sparkline } from "@/components/ui/sparkline";
import type { LiveQuotes } from "@/components/portfolio/live";
import { RemoveCell, RemovedRow, ROW_WITH_X } from "@/components/portfolio/remove";
import { useSparks } from "@/hooks/queries";
import { fmt, fmtVolume } from "@/lib/format";
import { nameOf } from "./name";

/** Every stock you follow, in the order you added them. */
export function FollowTable({
  symbols,
  live,
  removed,
  onRemove,
  onUndo,
}: {
  symbols: string[];
  live: LiveQuotes;
  removed: { name: string; at: number } | null;
  onRemove: (symbol: string, name: string, at: number) => void;
  onUndo: () => void;
}) {
  const sparks = useSparks(symbols);
  const gone = removed && <RemovedRow span={7} name={removed.name} onUndo={onUndo} />;
  return (
    <div className="scrollx">
      <table className="t watch">
        <thead>
          <tr>
            <th scope="col">Stock</th>
            <th scope="col">Day line</th>
            <th scope="col">Price</th>
            <th scope="col">Change</th>
            <th scope="col">52 week range</th>
            <th scope="col">Volume</th>
            <th scope="col">
              <span className="sr-only">Stop following</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {symbols.map((s, i) => {
            const q = live.of(s);
            const spark = sparks[s];
            const name = nameOf(s, q?.name);
            return (
              <Fragment key={s}>
                {removed?.at === i && gone}
                <LinkRow href={stockHref(s)} className={ROW_WITH_X}>
                  <NameCell href={stockHref(s)} name={name} detail={s} phone={s} />
                  <td className="c-s">
                    <Sparkline candles={spark?.candles} baseline={spark?.previousClose ?? q?.previousClose} width={150} height={34} />
                  </td>
                  <td className="c-p">
                    <FlashValue value={q?.last}>{q || !live.waiting ? fmt(q?.last) : "…"}</FlashValue>
                  </td>
                  <td className="c-c">{q ? <Change value={q.changePercent} /> : live.waiting ? "…" : "Did not load"}</td>
                  <td>
                    <RangeMark low={q?.yearLow} high={q?.yearHigh} last={q?.last} />
                  </td>
                  {/* An index reports a volume of zero, which only means there is none. */}
                  <td>{fmtVolume(q?.volume || undefined)}</td>
                  <RemoveCell label={`Stop following ${name}`} onRemove={() => onRemove(s, name, i)} />
                </LinkRow>
              </Fragment>
            );
          })}
          {removed && removed.at >= symbols.length && gone}
        </tbody>
      </table>
    </div>
  );
}
