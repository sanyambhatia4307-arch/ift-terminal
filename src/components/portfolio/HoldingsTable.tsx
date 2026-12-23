"use client";

import { Fragment } from "react";
import { FlashValue } from "@/components/ui/flash";
import { Tri } from "@/components/ui/icon";
import { LinkRow, NameCell, stockHref } from "@/components/ui/link-row";
import { direction, fmt } from "@/lib/format";
import { cn } from "@/lib/utils";
import { rupees, shares, signedRupees, type Position, type Totals } from "./positions";
import { RemoveCell, RemovedRow, ROW_WITH_X } from "./remove";

/** Rupees gained or lost, with the percentage when it is given. */
export function Gain({ value, pct }: { value: number; pct?: number }) {
  return (
    <span className={cn(direction(value), "whitespace-nowrap")}>
      <Tri value={value} />
      {signedRupees(value)}
      {pct !== undefined && <span className="ml-2">{fmt(Math.abs(pct), 1)}%</span>}
    </span>
  );
}

const COLUMNS = ["Stock", "Quantity", "Average price", "Price", "Invested", "Value", "Total profit", "Day profit", "Share"];

export function HoldingsTable({
  rows,
  totals,
  waiting,
  removed,
  onRemove,
  onUndo,
}: {
  rows: Position[];
  totals: Totals;
  waiting: boolean;
  removed: { name: string; at: number } | null;
  onRemove: (p: Position, at: number) => void;
  onUndo: () => void;
}) {
  const gone = removed && <RemovedRow span={COLUMNS.length + 1} name={removed.name} onUndo={onUndo} />;
  const none = waiting ? "…" : "n/a";
  return (
    <div className="scrollx">
      <table className="t">
        <thead>
          <tr>
            {COLUMNS.map((c) => (
              <th key={c} scope="col">
                {c}
              </th>
            ))}
            <th scope="col">
              <span className="sr-only">Remove</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((p, i) => {
            const href = stockHref(p.symbol);
            return (
              <Fragment key={p.id}>
                {removed?.at === i && gone}
                <LinkRow href={href} className={ROW_WITH_X}>
                  <NameCell href={href} name={p.name} detail={<span className="lap">{p.symbol}</span>} phone={shares(p.qty)} />
                  <td>{p.qty.toLocaleString("en-IN")}</td>
                  <td>{fmt(p.avgPrice)}</td>
                  <td>
                    <FlashValue value={p.quote?.last}>{p.quote ? fmt(p.quote.last) : none}</FlashValue>
                  </td>
                  <td>{rupees(p.invested)}</td>
                  <td className="c-p">
                    <FlashValue value={p.quote && p.value}>
                      <span className={cn(!p.quote && "text-second")}>{rupees(p.value)}</span>
                    </FlashValue>
                  </td>
                  <td className="c-c">
                    {p.profit === undefined ? (waiting ? "…" : "No price, at cost") : <Gain value={p.profit} pct={(p.profit / p.invested) * 100} />}
                  </td>
                  <td>{p.day === undefined ? none : <Gain value={p.day} />}</td>
                  <td>{totals.value > 0 ? `${fmt((p.value / totals.value) * 100, 1)}%` : "n/a"}</td>
                  <RemoveCell label={`Remove ${p.name}`} onRemove={() => onRemove(p, i)} />
                </LinkRow>
              </Fragment>
            );
          })}
          {removed && removed.at >= rows.length && gone}
        </tbody>
        {rows.length > 1 && totals.priced > 0 && (
          <tfoot className="max-[821px]:block">
            <tr className={ROW_WITH_X}>
              <td className="c-n">All {rows.length} holdings</td>
              <td colSpan={3} />
              <td>{rupees(totals.invested)}</td>
              <td className="c-p text-ink">{rupees(totals.value)}</td>
              <td className="c-c">
                <Gain value={totals.profit} pct={totals.profitPct} />
              </td>
              <td>
                <Gain value={totals.day} />
              </td>
              {/* As wide as the remove buttons above, so the figures line up on phones */}
              <td colSpan={2} className="max-[821px]:block max-[821px]:w-8 max-[821px]:[grid-area:x]" />
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}
