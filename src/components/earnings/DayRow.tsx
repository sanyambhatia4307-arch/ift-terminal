"use client";

import Link from "next/link";
import type { EarningsEntry } from "@/app/api/earnings/route";
import { aheadWords, companies, dayNumber, shortDay, weekday, type ResultDay } from "@/components/earnings/days";
import { ResultsBrief } from "@/components/earnings/EarningsBrief";
import { ExpandRow } from "@/components/ui/expand-row";
import { stockHref } from "@/components/ui/link-row";

/** "Confirmed" once the exchange has the date, else an estimate with the last day of its range. */
function status(e: EarningsEntry): string {
  if (e.confirmed) return "Confirmed";
  const end = e.end ? dayNumber(e.end) : null;
  return end && end !== dayNumber(e.start) ? `Estimated, by ${shortDay(end)}` : "Estimated";
}

/** One day: the date on the left, the companies that report on the right. */
export function DayRow({
  day,
  open,
  onToggle,
}: {
  day: ResultDay;
  open: ReadonlySet<string>;
  onToggle: (symbol: string) => void;
}) {
  return (
    <section
      id={`day-${day.day}`}
      className="grid scroll-mt-[76px] gap-x-8 gap-y-2 border-t border-rule py-5 md:grid-cols-[180px_minmax(0,1fr)]"
    >
      <div className="self-start md:sticky md:top-[88px]">
        <h3 className="!text-[26px] !leading-tight">{shortDay(day.day)}</h3>
        <p className="cap">
          {weekday(day.day)}, {aheadWords(day.ahead)}
        </p>
        {day.entries.length > 1 && <p className="cap">{companies(day.entries.length)}</p>}
      </div>
      <table className="t dense min-[821px]:table-fixed">
        <colgroup>
          <col style={{ width: "48%" }} />
          <col style={{ width: "18%" }} />
          <col style={{ width: "20%" }} />
          <col style={{ width: "14%" }} />
        </colgroup>
        <thead className="sr-only">
          <tr>
            <th scope="col">Company</th>
            <th scope="col">Sector</th>
            <th scope="col">Date</th>
            <th scope="col">Stock page</th>
          </tr>
        </thead>
        <tbody>
          {day.entries.map((e) => (
            <ExpandRow
              key={e.symbol}
              name={e.name}
              detail={<span className="lap">{e.symbol}</span>}
              phone={`${e.symbol}, ${e.sector}`}
              open={open.has(e.symbol)}
              onToggle={() => onToggle(e.symbol)}
              span={4}
              cells={
                <>
                  <td className="tl text-second">{e.sector}</td>
                  <td className={e.confirmed ? "c-c tl text-second" : "c-c tl"}>{status(e)}</td>
                  <td>
                    <Link className="more" href={stockHref(e.symbol)} prefetch={false} aria-label={`Stock page for ${e.name}`}>
                      Stock page
                    </Link>
                  </td>
                </>
              }
            >
              <Link className="more ph mb-5" href={stockHref(e.symbol)} prefetch={false}>
                Open the {e.symbol} stock page
              </Link>
              <ResultsBrief symbol={e.symbol} count={4} />
            </ExpandRow>
          ))}
        </tbody>
      </table>
    </section>
  );
}
