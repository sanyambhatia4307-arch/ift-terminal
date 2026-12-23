"use client";

import { useMemo, useState } from "react";
import { LinkRow, NameCell, stockHref } from "@/components/ui/link-row";
import { Section } from "@/components/ui/section";
import { Seg } from "@/components/ui/seg";
import { SkeletonRows } from "@/components/ui/skeleton";
import { useDeals } from "@/hooks/queries";
import { dealPositions, type DealPosition } from "@/lib/deals";
import { fmt, fmtInrCompact, fmtVolume } from "@/lib/format";
import { clientName, companyName } from "@/lib/names";

type View = "moved" | "sameDay";
const SHOWN = 12;
const SIDE = { bought: "Bought", sold: "Sold", both: "Bought and sold" } as const;

/** Large trades the exchange names each day, one line per client and stock. */
export function Deals() {
  const { data, isLoading, isError } = useDeals();
  const [view, setView] = useState<View>("moved");
  const [all, setAll] = useState(false);
  const split = useMemo(() => dealPositions(data?.deals ?? []), [data]);
  const rows = split[view];
  const day = data?.asOn?.replace(/-\d{4}$/, "").replace("-", " ");
  const none = split.moved.length + split.sameDay.length === 0;

  const who = (p: DealPosition) => clientName(p.client);

  return (
    <Section
      id="deals"
      className="stop"
      title="Large deals"
      right={
        none ? undefined : (
          <Seg
            label="Which deals"
            value={view}
            onChange={(v) => {
              setView(v);
              setAll(false);
            }}
            options={[
              { value: "moved", label: `Changed hands ${split.moved.length}` },
              { value: "sameDay", label: `In and out the same day ${split.sameDay.length}` },
            ]}
          />
        )
      }
      hint={
        <>
          {day ? `Reported for ${day}. ` : ""}A block deal is agreed ahead of time and goes through a separate window. A bulk deal
          is one client trading more than 0.5% of a company&apos;s shares in a day.
          {view === "sameDay" && " These are trading firms that bought and sold the same shares within the day."}
        </>
      }
    >
      {isLoading ? (
        <SkeletonRows rows={8} height={44} />
      ) : none ? (
        <p className="hint">
          {isError
            ? "The exchange is not answering. This list refreshes on its own every five minutes."
            : "No large deals reported yet. The exchange publishes them during and after market hours."}
        </p>
      ) : (
        <>
          <table className="t dense">
            <thead>
              <tr>
                <th scope="col">Stock</th>
                <th scope="col" className="tl">
                  Client
                </th>
                <th scope="col" className="tl">
                  Side
                </th>
                <th scope="col">Shares</th>
                <th scope="col">Average price</th>
                <th scope="col">Value</th>
                <th scope="col">Type</th>
              </tr>
            </thead>
            <tbody>
              {(all ? rows : rows.slice(0, SHOWN)).map((p) => (
                <LinkRow key={p.key} href={stockHref(p.symbol)}>
                  <NameCell
                    href={stockHref(p.symbol)}
                    name={companyName(p.symbol, p.name)}
                    phone={`${SIDE[p.side]} by ${who(p)}`}
                  />
                  <td className="tl">
                    <span className="clip">{who(p)}</span>
                  </td>
                  <td className="tl">{SIDE[p.side]}</td>
                  <td>{fmtVolume(p.shares)}</td>
                  <td>{fmt(p.price)}</td>
                  <td className="c-p">{fmtInrCompact(p.value)}</td>
                  <td className="c-c">{p.block ? "Block" : "Bulk"}</td>
                </LinkRow>
              ))}
            </tbody>
          </table>
          {rows.length > SHOWN && !all && (
            <div className="after">
              <button type="button" className="btn" onClick={() => setAll(true)}>
                Show all {rows.length} deals
              </button>
            </div>
          )}
        </>
      )}
    </Section>
  );
}
