"use client";

import Link from "next/link";
import { Change } from "@/components/ui/change";
import { FlashValue } from "@/components/ui/flash";
import { LinkRow, NameCell, stockHref } from "@/components/ui/link-row";
import { RangeMark } from "@/components/ui/range-bar";
import { Section } from "@/components/ui/section";
import { SkeletonRows } from "@/components/ui/skeleton";
import { Sparkline } from "@/components/ui/sparkline";
import { useIndices, useSparks } from "@/hooks/queries";
import { fmt } from "@/lib/format";
import { indexLabel } from "@/lib/names";

export function IndexTable() {
  const { data, isLoading } = useIndices();
  const rows = data?.headline ?? [];
  const sparks = useSparks(rows.map((r) => r.symbol));

  return (
    <Section title="Indices" right={<Link href="/markets">All markets</Link>}>
      {isLoading ? (
        <SkeletonRows rows={8} height={66} />
      ) : !rows.length ? (
        <p className="hint">Index levels are not loading. They refresh on their own every 30 seconds.</p>
      ) : (
        <table className="t roomy">
          <thead>
            <tr>
              <th scope="col">Index</th>
              <th scope="col">Day line</th>
              <th scope="col">Level</th>
              <th scope="col">Change</th>
              <th scope="col">52 week range</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const spark = sparks[r.symbol];
              return (
                <LinkRow key={r.symbol} href={stockHref(r.symbol)}>
                  <NameCell
                    href={stockHref(r.symbol)}
                    name={indexLabel(r.symbol)}
                    phone={r.yearLow ? `52 weeks ${fmt(r.yearLow, 0)} to ${fmt(r.yearHigh, 0)}` : undefined}
                  />
                  <td>
                    <Sparkline candles={spark?.candles} baseline={spark?.previousClose} />
                  </td>
                  <td className="c-p">
                    <FlashValue value={r.last}>{fmt(r.last)}</FlashValue>
                  </td>
                  <td className="c-c">
                    <Change value={r.changePercent} />
                  </td>
                  <td>
                    <RangeMark low={r.yearLow} high={r.yearHigh} last={r.last} />
                  </td>
                </LinkRow>
              );
            })}
          </tbody>
        </table>
      )}
    </Section>
  );
}
