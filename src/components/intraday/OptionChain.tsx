"use client";

import { Fragment } from "react";
import { Section } from "@/components/ui/section";
import { Skeleton } from "@/components/ui/skeleton";
import { useOptionChain } from "@/hooks/queries";
import { SERIES } from "@/lib/colour";
import { fmt, fmtVolume } from "@/lib/format";
import { r1 } from "@/lib/horizon";
import type { OptionChainData } from "@/types/market";

const CALLS = SERIES[0];
const PUTS = SERIES[1];

function ratioWords(pcr: number): string {
  if (pcr >= 1.3) return "That is heavy in puts, which is often read as support below the price.";
  if (pcr <= 0.75) return "That is heavy in calls, which is often read as resistance above the price.";
  return "That is balanced.";
}

export function OptionChain({ symbol, name }: { symbol: string; name: string }) {
  const { data, isLoading, isFetching, refetch } = useOptionChain(symbol);

  return (
    <div className="row">
      <Section title="Option chain" className="c12">
        {isLoading ? (
          <Skeleton className="h-[640px] w-full" />
        ) : data?.rows.length ? (
          <Chain d={data} />
        ) : symbol === "SENSEX" ? (
          <p className="hint">
            Sensex options trade on the BSE, and our feed only has the NSE. Choose one of the Nifty indices to see an
            option chain.
          </p>
        ) : (
          <div className="none pt-2!">
            <p>
              The NSE did not send the {name} option chain. It sometimes blocks requests like ours. The plan and the
              levels above do not need it.
            </p>
            <button type="button" className="btn" disabled={isFetching} onClick={() => refetch()}>
              {isFetching ? "Trying…" : "Try again"}
            </button>
          </div>
        )}
      </Section>
    </div>
  );
}

function Chain({ d }: { d: OptionChainData }) {
  const rows = d.rows.slice().sort((a, b) => b.strike - a.strike);
  const top = Math.max(...rows.flatMap((r) => [r.ceOI ?? 0, r.peOI ?? 0]), 1);
  const price = d.underlying;
  const under = price === undefined ? -1 : rows.findIndex((r) => r.strike <= price);
  const slot = price === undefined ? -1 : under < 0 ? rows.length : under;
  const marks = (strike: number) =>
    [strike === d.maxPain && "max pain", strike === d.resistance && "most calls", strike === d.support && "most puts"]
      .filter(Boolean)
      .join(", ");
  const offChart = (strike: number) => (rows.some((r) => r.strike === strike) ? "" : " It is outside the strikes drawn here.");

  const now = (
    <tr key="now">
      <td colSpan={3} className="h-8! p-0!">
        <span className="flex items-center gap-3">
          <i className="h-[2px] flex-1 bg-ink" />
          <b className="font-medium">Price {fmt(price)}</b>
          <i className="h-[2px] flex-1 bg-ink" />
        </span>
      </td>
    </tr>
  );

  return (
    <>
      <p className="hint">
        Open interest is the number of option contracts still open at a strike, the price written into the contract. This
        is the nearest expiry{d.expiry ? `, ${d.expiry.replace(/-/g, " ")}` : ""}.
      </p>
      <div className="row near mt-8!">
        <div className="c7">
          <div className="mb-4 flex flex-wrap gap-x-7 gap-y-1 text-[14px]">
            <Key colour={CALLS} text={`Calls, ${fmtVolume(d.totalCallOI)} open in all`} />
            <Key colour={PUTS} text={`Puts, ${fmtVolume(d.totalPutOI)} open in all`} />
          </div>
          <table className="t keep table-fixed">
            <colgroup>
              <col />
              <col className="w-[104px]" />
              <col />
            </colgroup>
            <thead>
              <tr>
                <th scope="col" className="pr-3 text-right!">
                  Calls open
                </th>
                <th scope="col" className="px-0! text-center!">
                  Strike
                </th>
                <th scope="col" className="pl-3 text-left!">
                  Puts open
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => {
                const note = marks(r.strike);
                return (
                  <Fragment key={r.strike}>
                    {i === slot && now}
                    <tr>
                      <td className="h-9! p-0!">
                        <Bar value={r.ceOI} top={top} colour={CALLS} left />
                      </td>
                      <th scope="row" className="px-0! py-1! text-center! leading-tight">
                        <span className={note ? "font-medium" : undefined}>{fmt(r.strike, 0)}</span>
                        {note && <span className="block text-[12px] whitespace-normal text-second">{note}</span>}
                      </th>
                      <td className="h-9! p-0!">
                        <Bar value={r.peOI} top={top} colour={PUTS} />
                      </td>
                    </tr>
                  </Fragment>
                );
              })}
              {slot === rows.length && now}
            </tbody>
          </table>
        </div>
        <dl className="facts c5 self-start">
          <dt>{fmt(d.pcr)}</dt>
          <dd>
            <b>is the put to call ratio.</b> It is all open puts divided by all open calls.
            {d.pcr !== undefined && ` ${ratioWords(d.pcr)}`}
          </dd>
          <dt>{fmt(d.maxPain, 0)}</dt>
          <dd>
            <b>is max pain,</b> the strike where option buyers as a group would get the least back at expiry. Some traders
            expect the price to drift towards it, but nothing makes it do so.
            {d.maxPain !== undefined && offChart(d.maxPain)}
          </dd>
          <dt>{fmt(d.resistance, 0)}</dt>
          <dd>
            <b>has the most open calls,</b> so it is read as resistance.
            {d.resistance !== undefined && price !== undefined && d.resistance < price && " The price is already above it."}
            {d.resistance !== undefined && offChart(d.resistance)}
          </dd>
          <dt>{fmt(d.support, 0)}</dt>
          <dd>
            <b>has the most open puts,</b> so it is read as support.
            {d.support !== undefined && price !== undefined && d.support > price && " The price is already below it."}
            {d.support !== undefined && offChart(d.support)}
          </dd>
        </dl>
      </div>
      <p className="cap mt-6">From the NSE, updated about every 90 seconds. Open interest is in contracts.</p>
    </>
  );
}

function Key({ colour, text }: { colour: string; text: string }) {
  return (
    <span className="inline-flex items-center gap-2">
      <i className="h-[10px] w-[22px]" style={{ background: colour }} />
      {text}
    </span>
  );
}

function Bar({ value, top, colour, left = false }: { value?: number; top: number; colour: string; left?: boolean }) {
  return (
    <span className={`flex items-center gap-2 ${left ? "flex-row-reverse" : ""}`}>
      <i
        className="h-[14px] shrink-0"
        style={{ background: colour, width: `calc((100% - 74px) * ${r1(((value ?? 0) / top) * 100) / 100})` }}
      />
      <span className="text-[13px] text-second">{fmtVolume(value)}</span>
    </span>
  );
}
