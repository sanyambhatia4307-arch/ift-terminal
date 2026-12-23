"use client";

import { useMemo, useState } from "react";
import { PriceCanvas, ReadLine, type Level } from "@/components/chart/PriceCanvas";
import { Section } from "@/components/ui/section";
import type { IntradayAnalysis } from "@/lib/analysis/intraday-types";
import { fmt, fmtDay, fmtTime } from "@/lib/format";
import { extent } from "@/lib/horizon";

/** The few lines worth drawing: the plan, then the nearest levels that do not sit on top of it. */
function pickLines(a: IntradayAnalysis) {
  const { levels: l, plan: p, last } = a;
  const [lo, hi] = extent(a.candles.flatMap((c) => [c.low, c.high]));
  const span = Math.max(hi - lo, last * 0.002);
  const lines: Level[] = [];
  const add = (price: number, label: string) => {
    if (lines.every((x) => Math.abs(x.price - price) > span * 0.05)) lines.push({ price, label });
  };

  if (p.direction === "WAIT") {
    if (l.tc - l.bc < span * 0.08) lines.push({ price: l.pivot, label: "Middle band", tone: "blue", strong: true });
    else
      lines.push(
        { price: l.tc, label: "Buy signal above", tone: "blue", strong: true },
        { price: l.bc, label: "Sell signal below", tone: "blue", strong: true }
      );
  } else {
    lines.push(
      { price: p.entry, label: p.direction === "LONG" ? "Buy above" : "Sell below", tone: "blue", strong: true },
      { price: p.stop, label: "Stop", strong: true },
      { price: p.target1, label: "Target 1" }
    );
    if (p.target2 !== p.target1) lines.push({ price: p.target2, label: "Target 2" });
    add(l.pivot, "Pivot");
  }
  const steps: Array<[number, string]> = [
    [l.r1, "Resistance 1"], [l.r2, "Resistance 2"], [l.r3, "Resistance 3"],
    [l.s1, "Support 1"], [l.s2, "Support 2"], [l.s3, "Support 3"],
  ];
  const above = steps.filter(([v]) => v > last).sort((x, y) => x[0] - y[0])[0];
  const below = steps.filter(([v]) => v <= last).sort((x, y) => y[0] - x[0])[0];
  if (above) add(...above);
  if (below) add(...below);

  const near = (x: Level) => Math.abs(x.price - last) <= span * 2;
  return { near: lines.filter(near), far: lines.filter((x) => !near(x)) };
}

const named = (lines: Level[]) =>
  lines
    .slice()
    .sort((x, y) => y.price - x.price)
    .map((x) => `${x.label} ${fmt(x.price)}`)
    .join(", ");

export function DayChart({ a, name }: { a: IntradayAnalysis; name: string }) {
  const [at, setAt] = useState<number | null>(null);
  const { near, far } = useMemo(() => pickLines(a), [a]);
  const candles = a.candles;
  const end = candles[candles.length - 1];
  // Lines do not stretch the price axis, so one point per line makes room for it.
  const paths = useMemo(
    () => (end ? near.map((x) => ({ points: [{ time: end.time, value: x.price }] })) : []),
    [near, end]
  );

  return (
    <div className="row">
      <Section title={end ? `Five minute bars, ${fmtDay(end.time)}` : "Five minute bars"} className="c12">
        <ReadLine
          candle={at !== null ? candles[at] : undefined}
          before={at !== null && at > 0 ? candles[at - 1].close : undefined}
          time={fmtTime}
          hint="Point at the chart to read any bar. On a phone, press and hold."
        />
        {candles.length ? (
          <PriceCanvas
            candles={candles}
            intraday
            volume={false}
            levels={near}
            paths={paths}
            onRead={setAt}
            label={`${name} in five minute bars, with these lines: ${named(near)}`}
            className="md:h-[460px]"
          />
        ) : (
          <p className="hint py-16">No bars yet. The first one arrives about five minutes after the market opens.</p>
        )}
        <p className="hint mt-4">
          Lines on the chart: {named(near)}.{far.length > 0 && ` Too far away to draw: ${named(far)}.`}
        </p>
      </Section>
    </div>
  );
}
