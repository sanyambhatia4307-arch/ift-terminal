"use client";

import { Change } from "@/components/ui/change";
import { LinkRow, NameCell, stockHref } from "@/components/ui/link-row";
import { Section } from "@/components/ui/section";
import { SkeletonRows } from "@/components/ui/skeleton";
import { useTopPicks } from "@/hooks/queries";
import { fmt, fmtPct } from "@/lib/format";

/** The Nifty 50 ranked by price trend alone. */
export function TrendTable() {
  const { data, isLoading } = useTopPicks();
  return (
    <Section
      title="Strongest trends"
      hint="The Nifty 50 ranked by price trend alone, so this is a ranking and not advice."
    >
      {isLoading ? (
        <SkeletonRows rows={6} />
      ) : !data?.length ? (
        <p className="hint">The ranking is not ready yet. It needs a year of prices for each stock.</p>
      ) : (
        <table className="t">
          <thead>
            <tr>
              <th scope="col">Stock</th>
              <th scope="col" className="lap">
                Why it ranks
              </th>
              <th scope="col">Price</th>
              <th scope="col">1 month</th>
              <th scope="col">3 months</th>
              <th scope="col">RSI</th>
              <th scope="col">Trend score</th>
            </tr>
          </thead>
          <tbody>
            {data.map((r) => {
              const score = Math.round(r.score * 100);
              return (
                <LinkRow key={r.symbol} href={stockHref(r.symbol)}>
                  <NameCell
                    href={stockHref(r.symbol)}
                    name={r.name}
                    detail={r.sector}
                    phone={`Trend score ${score}, 3 months ${fmtPct(r.return3M, true, 1)}`}
                  />
                  <td className="lap">
                    <span className="cap">{r.rationale}</span>
                  </td>
                  <td className="c-p">{fmt(r.last)}</td>
                  <td className="c-c">
                    <span className="cap min-[821px]:hidden">1 month </span>
                    <Change value={r.return1M} digits={1} />
                  </td>
                  <td>
                    <Change value={r.return3M} digits={1} />
                  </td>
                  <td>{fmt(r.rsi14, 0)}</td>
                  <td>
                    <b className="nm">{score}</b>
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
