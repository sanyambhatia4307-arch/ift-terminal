"use client";

import type { Listing } from "@/app/api/ipos/route";
import { Change } from "@/components/ui/change";
import { LinkRow, NameCell, stockHref } from "@/components/ui/link-row";
import { Section } from "@/components/ui/section";
import { fmtDate, fmtInr, fmtPct } from "@/lib/format";

/** Since the close of the first day, in percent. */
const sinceFirst = (l: Listing) => (l.last && l.firstClose ? (l.last / l.firstClose - 1) * 100 : undefined);

function phoneLine(l: Listing): string {
  const move = sinceFirst(l);
  if (!l.since || move === undefined) return `On the ${l.exchange}`;
  return `${fmtPct(move, true, 0)} since ${fmtDate(l.since)}`;
}

/** The companies from our list that have had their IPO, with live prices. */
export function ListedTable({ listed }: { listed: Listing[] }) {
  return (
    <Section title="Now trading" hint="These were on our IPO list. Each now has its own stock page, with the chart and the accounts.">
      <table className="t">
        <thead>
          <tr>
            <th scope="col">Company</th>
            <th scope="col" className="max-[1000px]:hidden">Sector</th>
            <th scope="col">First traded</th>
            <th scope="col">First day&apos;s close</th>
            <th scope="col">Price</th>
            <th scope="col">Today</th>
            <th scope="col">Since the first close</th>
          </tr>
        </thead>
        <tbody>
          {listed.map((l) => (
            <LinkRow key={l.symbol} href={stockHref(l.symbol)}>
              <NameCell href={stockHref(l.symbol)} name={l.company} detail={l.exchange} phone={phoneLine(l)} />
              <td className="text-second max-[1000px]:hidden">{l.sector}</td>
              <td>{l.since ? fmtDate(l.since) : "n/a"}</td>
              <td>{fmtInr(l.firstClose)}</td>
              <td className="c-p">{fmtInr(l.last)}</td>
              <td className="c-c">
                <Change value={l.changePercent} />
              </td>
              <td>
                <Change value={sinceFirst(l)} digits={1} />
              </td>
            </LinkRow>
          ))}
        </tbody>
      </table>
    </Section>
  );
}
