"use client";

import { Change } from "@/components/ui/change";
import { LinkRow, NameCell, stockHref } from "@/components/ui/link-row";
import { RangeMark } from "@/components/ui/range-bar";
import { SkeletonRows } from "@/components/ui/skeleton";
import { useConstituents } from "@/hooks/queries";
import { fmt, fmtVolume } from "@/lib/format";
import { companyName } from "@/lib/names";

/** The companies inside an index, best day first. */
export function Constituents({ index }: { index: string }) {
  const { data, isLoading } = useConstituents(index);
  if (isLoading) return <SkeletonRows rows={8} height={44} />;
  if (!data?.supported || !data.stocks.length) return <p className="hint">The list of companies in this index is not in our feed.</p>;
  return (
    <table className="t dense">
      <thead>
        <tr>
          <th scope="col">Company</th>
          <th scope="col">Price</th>
          <th scope="col">Change</th>
          <th scope="col">Day range</th>
          <th scope="col">52 week range</th>
          <th scope="col">Volume</th>
        </tr>
      </thead>
      <tbody>
        {data.stocks.map((s) => (
          <LinkRow key={s.symbol} href={stockHref(s.symbol)}>
            <NameCell href={stockHref(s.symbol)} name={companyName(s.symbol, s.name)} detail={s.symbol} phone={s.symbol} />
            <td className="c-p">{fmt(s.last)}</td>
            <td className="c-c">
              <Change value={s.changePercent} />
            </td>
            <td>
              <RangeMark low={s.low} high={s.high} last={s.last} name="day's" />
            </td>
            <td>
              <RangeMark low={s.yearLow} high={s.yearHigh} last={s.last} />
            </td>
            <td>{fmtVolume(s.volume)}</td>
          </LinkRow>
        ))}
      </tbody>
    </table>
  );
}
