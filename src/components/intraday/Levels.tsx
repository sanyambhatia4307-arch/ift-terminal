import { Fragment } from "react";
import { Section } from "@/components/ui/section";
import type { IntradayAnalysis } from "@/lib/analysis/intraday-types";
import { fmt, fmtChange, fmtDay, fmtPct } from "@/lib/format";

/** Closes the hairline between two dark cells. */
const JOIN = "shadow-[1px_0_0_var(--ink)]";

/** Every level from high to low, with the price in its place between them. */
export function Levels({ a }: { a: IntradayAnalysis }) {
  const { levels: l, last, basisSession: b } = a;
  const all: Array<[string, string, number | undefined]> = [
    ["Resistance 3", "R3", l.r3],
    ["Resistance 2", "R2", l.r2],
    ["Resistance 1", "R1", l.r1],
    ["Middle band, top", "TC", l.tc],
    ["Pivot", "P", l.pivot],
    ["Middle band, bottom", "BC", l.bc],
    ["Support 1", "S1", l.s1],
    ["Support 2", "S2", l.s2],
    ["Support 3", "S3", l.s3],
    ["Opening range, high", "first 15 minutes", l.orHigh],
    ["Opening range, low", "first 15 minutes", l.orLow],
    ["Average of 20 bars", "EMA 20", l.ema20],
  ];
  const rows = all
    .filter((r): r is [string, string, number] => r[2] !== undefined)
    .sort((x, y) => y[2] - x[2]);
  const under = rows.findIndex((r) => r[2] <= last);
  const slot = under < 0 ? rows.length : under;

  const now = (
    <tr key="now">
      <th scope="row" className={`bg-ink text-white ${JOIN}`}>
        <span className="font-medium">{a.marketOpen ? "Price now" : "Last price"}</span>
      </th>
      <td className={`bg-ink font-medium text-white ${JOIN}`}>{fmt(last)}</td>
      <td className={`bg-ink max-[820px]:rounded-r-[4px] ${JOIN} max-[820px]:shadow-none`} />
      <td className="bg-ink max-[820px]:hidden" />
    </tr>
  );

  return (
    <div className="row">
      <Section title="Where the price sits" className="c7">
        <table className="t keep dense">
          <thead>
            <tr>
              <th scope="col">Level</th>
              <th scope="col">Price</th>
              <th scope="col" className="max-[820px]:pr-3">Points away</th>
              <th scope="col" className="max-[820px]:hidden">
                In percent
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([name, code, v], i) => (
              <Fragment key={name}>
                {i === slot && now}
                <tr>
                  <th scope="row">
                    {name} <span className="cap ml-1 max-[820px]:hidden">{code}</span>
                  </th>
                  <td>{fmt(v)}</td>
                  <td className="text-second max-[820px]:pr-3">{fmtChange(v - last)}</td>
                  <td className="text-second max-[820px]:hidden">{fmtPct((v / last - 1) * 100)}</td>
                </tr>
              </Fragment>
            ))}
            {slot === rows.length && now}
          </tbody>
        </table>
      </Section>
      <section className="c5">
        <h3>Worked out from {fmtDay(b.date)}</h3>
        <dl className="list mt-2">
          <div>
            <dt>High</dt>
            <dd>{fmt(b.high)}</dd>
          </div>
          <div>
            <dt>Low</dt>
            <dd>{fmt(b.low)}</dd>
          </div>
          <div>
            <dt>Close</dt>
            <dd>{fmt(b.close)}</dd>
          </div>
          <div>
            <dt>Opening range, first 15 minutes</dt>
            <dd>
              {l.orHigh === undefined
                ? "After the next open"
                : a.candles.length < 3
                  ? "Still forming"
                  : `${fmt(l.orLow)} to ${fmt(l.orHigh)}`}
            </dd>
          </div>
        </dl>
        <p className="hint mt-5">
          The pivot is the average of that day&apos;s high, low and close. The middle band sits around it. Traders call it
          the central pivot range, or CPR.
        </p>
        <p className="hint mt-3">
          Resistance levels are steps above the pivot where a rise may slow. Support levels are steps below it where a
          fall may slow. The price can go straight through any of them.
        </p>
      </section>
    </div>
  );
}
