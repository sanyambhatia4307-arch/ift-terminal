"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import type { CommodityRow } from "@/app/api/commodities/route";
import { CommodityPart } from "@/components/commodities/CommodityPart";
import { PageHeader } from "@/components/shell/PageHeader";
import { Change, changeWords } from "@/components/ui/change";
import { ExpandRow } from "@/components/ui/expand-row";
import { FlashValue } from "@/components/ui/flash";
import { RangeMark } from "@/components/ui/range-bar";
import { Section } from "@/components/ui/section";
import { Skeleton, SkeletonRows } from "@/components/ui/skeleton";
import { get } from "@/hooks/queries";
import { direction, fmt, fmtDate, fmtInr } from "@/lib/format";

interface CommodityGroup {
  group: string;
  rows: CommodityRow[];
}

const FOUR_DAYS = 4 * 24 * 60 * 60;

const inDollars = (r: CommodityRow) => r.currency === "USD";
const worldPrice = (r: CommodityRow) => `US$${fmt(r.last, r.last < 10 ? 3 : 2)}`;
const rupees = (n: number | undefined) => fmtInr(n, n !== undefined && n >= 1000 ? 0 : 2);
/** The feed can hold on to an old price, and its change then means nothing. */
const isOld = (r: CommodityRow) => !!r.asOf && Date.now() / 1000 - r.asOf > FOUR_DAYS;

/** What moved, from the numbers alone. */
function dayWords(rows: CommodityRow[], dollar?: CommodityRow): string {
  const world = rows.filter(inDollars);
  if (!world.length) return "";
  const up = world.filter((r) => direction(r.changePercent) === "up").length;
  const down = world.filter((r) => direction(r.changePercent) === "down").length;
  const most = world.reduce((a, b) => (Math.abs(b.changePercent) > Math.abs(a.changePercent) ? b : a));
  const count =
    down === world.length
      ? `All ${world.length} world prices are down.`
      : up === world.length
        ? `All ${world.length} world prices are up.`
        : `${up} of the ${world.length} world prices ${up === 1 ? "is" : "are"} up and ${down} ${down === 1 ? "is" : "are"} down.`;
  const mover = direction(most.changePercent) === "flat" ? "" : ` ${most.label} moved the most, ${changeWords(most.changePercent)}.`;
  const fx = dollar ? ` The dollar is ${changeWords(dollar.changePercent)} against the rupee.` : "";
  return count + mover + fx;
}

export function CommoditiesView() {
  const { data, isError, refetch } = useQuery({
    queryKey: ["commodities"],
    queryFn: () => get<CommodityGroup[]>("/api/commodities"),
    refetchInterval: 60_000,
    staleTime: 30_000,
  });
  const [open, setOpen] = useState<string | null>(null);

  const rows = data?.flatMap((g) => g.rows) ?? [];
  const find = (symbol: string) => rows.find((r) => r.symbol === symbol);
  const gold = find("GC=F");
  const silver = find("SI=F");
  const brent = find("BZ=F");
  const dollar = find("INR=X");
  const failed = isError && !data;

  return (
    <>
      <PageHeader
        title="Commodities"
        big={
          gold ? (
            rupees(gold.inrValue)
          ) : data || failed ? undefined : (
            <span role="img" aria-label="Loading" className="wait h-[.8em] w-[4.4em] max-w-full" />
          )
        }
        move={
          gold ? (
            `for ${gold.inrUnit} of gold, before duty and tax. The world price is ${changeWords(gold.changePercent)} in dollars.`
          ) : failed ? (
            "Commodity prices are not loading right now."
          ) : data ? undefined : (
            <span className="wait h-[1.3em] w-[18em] max-w-full" />
          )
        }
        line={{ symbol: "GC=F", label: "Gold, US dollars an ounce" }}
      />
      <div className="ground wrap">
        {failed ? (
          <div className="none">
            <p>The price feed did not answer. The page tries again on its own every minute.</p>
            <button type="button" className="btn" onClick={() => refetch()}>
              Try again
            </button>
          </div>
        ) : (
          <>
            <div className="row first">
              <div className="c5">
                {data ? (
                  <p className="brief">{dayWords(rows, dollar)}</p>
                ) : (
                  <Skeleton className="h-36 w-full" />
                )}
              </div>
              <dl className="facts c7">
                {!data && <Skeleton className="col-span-2 h-44 w-full" />}
                {silver && (
                  <>
                    <dt>{rupees(silver.inrValue)}</dt>
                    <dd>
                      <b>for {silver.inrUnit} of silver.</b> The world price is {worldPrice(silver)} {silver.unit},{" "}
                      {changeWords(silver.changePercent)}.
                    </dd>
                  </>
                )}
                {brent && (
                  <>
                    <dt>{rupees(brent.inrValue)}</dt>
                    <dd>
                      <b>for {brent.inrUnit} of Brent crude,</b> the oil price most of the world quotes. That is{" "}
                      {worldPrice(brent)}, {changeWords(brent.changePercent)}.
                    </dd>
                  </>
                )}
                {dollar && (
                  <>
                    <dt>{rupees(dollar.inrValue)}</dt>
                    <dd>
                      <b>for one US dollar,</b> {changeWords(dollar.changePercent)}. A dearer dollar lifts the rupee prices
                      here even when the world price stands still.
                    </dd>
                  </>
                )}
              </dl>
            </div>

            <div className="row">
              <Section
                title="All prices"
                hint="Open a row for its chart, score and headlines. The change is in the world price since the previous close. For funds and the dollar it is in rupees."
                className="c12"
              >
                {!data ? (
                  <SkeletonRows rows={16} height={48} />
                ) : !rows.length ? (
                  <p className="hint">The feed sent no prices. They are asked for again every minute.</p>
                ) : (
                  <table className="t">
                    <thead>
                      <tr>
                        <th scope="col">Price for</th>
                        <th scope="col">In rupees</th>
                        <th scope="col">World price</th>
                        <th scope="col" className="text-left">
                          <span className="sr-only">Unit</span>
                        </th>
                        <th scope="col">Change</th>
                        <th scope="col">52 week range</th>
                      </tr>
                    </thead>
                    {data.map(
                      (g) =>
                        g.rows.length > 0 && (
                          <tbody key={g.group}>
                            <tr className="hover:bg-transparent max-[820px]:min-h-0!">
                              <th
                                scope="rowgroup"
                                colSpan={6}
                                className="pt-9 pb-2 text-left text-[19px] font-medium text-ink max-[820px]:pt-6 max-[820px]:pl-0"
                              >
                                {g.group}
                              </th>
                            </tr>
                            {g.rows.map((r) => (
                              <Row
                                key={r.symbol}
                                row={r}
                                open={open === r.symbol}
                                onToggle={() => setOpen(open === r.symbol ? null : r.symbol)}
                              />
                            ))}
                          </tbody>
                        )
                    )}
                  </table>
                )}
              </Section>
            </div>

            <div className="row">
              <Section title="How the rupee prices are worked out" className="c7">
                <p className="read">
                  We take the world price in dollars, multiply it by the dollar rate and change it to the unit used in
                  India. That is before import duty and tax, so a jeweller or a pump will charge more.
                </p>
              </Section>
              <div className="c5 self-end">
                <p className="hint">
                  The Indian funds follow gold and silver and trade on the NSE like shares, so their price is already in
                  rupees. Mutual funds that hold these funds follow them a day later.
                </p>
                <p className="hint mt-3">Prices can be up to 15 minutes late. Not investment advice.</p>
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}

function Row({ row: r, open, onToggle }: { row: CommodityRow; open: boolean; onToggle: () => void }) {
  const world = inDollars(r);
  return (
    <ExpandRow
      name={r.label}
      detail={r.inrUnit}
      phone={world ? `${r.inrUnit}, ${worldPrice(r)} ${r.unit}` : r.inrUnit}
      open={open}
      onToggle={onToggle}
      span={6}
      cells={
        <>
          <td className="c-p text-[17px]">
            <FlashValue value={r.inrValue}>{rupees(r.inrValue)}</FlashValue>
          </td>
          <td>{world ? worldPrice(r) : <span className="cap">Set in rupees</span>}</td>
          <td className="tl pl-2">{world && <span className="cap">{r.unit}</span>}</td>
          <td className="c-c">
            {isOld(r) ? <span className="cap">Old, {fmtDate(r.asOf!)}</span> : <Change value={r.changePercent} />}
          </td>
          <td>
            <RangeMark low={r.yearLow} high={r.yearHigh} last={r.last} />
          </td>
        </>
      }
    >
      <CommodityPart row={r} />
    </ExpandRow>
  );
}
