"use client";

import { useMemo, useState } from "react";
import { PriceCanvas, ReadLine, type Level, type Path } from "@/components/chart/PriceCanvas";
import { AHEAD, RANGE_OPTIONS, rangeOf, type RangeKey } from "@/components/stock/ranges";
import { Change } from "@/components/ui/change";
import { Tri } from "@/components/ui/icon";
import { Seg } from "@/components/ui/seg";
import { Skeleton } from "@/components/ui/skeleton";
import { useAnalysis, useChart, useForecast } from "@/hooks/queries";
import { changeClass, fmt, fmtDate, fmtDay, fmtPct, fmtTime } from "@/lib/format";
import type { ForecastResult } from "@/lib/analysis/forecast";

const STYLES = [
  { value: "candles", label: "Candles" },
  { value: "line", label: "Line" },
] as const;

const MODEL_NAMES: Array<[string, string]> = [
  ["deepseek", "DeepSeek"],
  ["gpt-4o-mini", "GPT-4o mini"],
  ["gemma", "Gemma"],
  ["nemotron", "Nemotron"],
];
const modelName = (m: string) => MODEL_NAMES.find(([k]) => m.includes(k))?.[1] ?? m.split("/").pop() ?? m;

/** Sessions the AI models were asked about, before the result is scaled to ours. */
const MODEL_SESSIONS = 45;

function drawing(f: ForecastResult, lastTime: number, lastClose: number) {
  const start = { time: lastTime, value: lastClose };
  const run = (k: "bull" | "base" | "bear") => [
    start,
    ...f.projection.filter((p) => p.time > lastTime).map((p) => ({ time: p.time, value: p[k] })),
  ];
  const paths: Path[] = [
    { points: run("bull"), tone: "quiet", dashed: true, label: "High" },
    { points: run("base"), tone: "blue", width: 2, dashed: true, label: "Middle" },
    { points: run("bear"), tone: "quiet", dashed: true, label: "Low" },
  ];
  for (const rail of [f.shape?.resistance, f.shape?.support]) {
    if (rail)
      paths.push({
        points: [
          { time: rail.p1.time, value: rail.p1.price },
          { time: rail.p2.time, value: rail.p2.price },
        ],
        tone: "ink",
        loose: true,
      });
  }
  const s = f.shape;
  const levels: Level[] = s?.breakoutLevel
    ? [{ price: s.breakoutLevel, label: s.breakoutDirection === "up" ? "Watch for a close above" : "Watch for a close below" }]
    : [];
  return { paths, levels };
}

export function PriceDetail({
  symbol,
  name,
  rangeKey,
  onRange,
}: {
  symbol: string;
  name: string;
  rangeKey: RangeKey;
  onRange: (r: RangeKey) => void;
}) {
  const spec = rangeOf(rangeKey);
  const { data: chart, isLoading } = useChart(symbol, spec.range, spec.interval);
  const { data: f } = useForecast(symbol, AHEAD);
  const { data: a } = useAnalysis(symbol);
  const [style, setStyle] = useState<"candles" | "line">("candles");
  const [ahead, setAhead] = useState(true);
  const [at, setAt] = useState<number | null>(null);

  const candles = useMemo(() => chart?.candles ?? [], [chart]);
  const intraday = rangeKey === "1D" || rangeKey === "5D";
  const last = candles[candles.length - 1];
  const extra = useMemo(
    () => (f && last && spec.fan && ahead ? drawing(f, last.time, last.close) : null),
    [f, last, spec.fan, ahead]
  );
  const when = (t: number) => (rangeKey === "1D" ? fmtTime(t) : intraday ? `${fmtDay(t)}, ${fmtTime(t)}` : fmtDate(t));
  const t = a?.technicals;
  const shape = f?.shape;

  return (
    <section className="row stop" id="chart">
      <div className="c12">
        <div className="hd" style={{ marginBottom: 12 }}>
          <h2>Price in detail</h2>
        </div>
        <div className="tools">
          <Seg label="Range" options={RANGE_OPTIONS} value={rangeKey} onChange={onRange} />
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <Seg label="Chart style" options={STYLES} value={style} onChange={setStyle} />
            {f && spec.fan && (
              <label className="tick">
                <input type="checkbox" checked={ahead} onChange={(e) => setAhead(e.target.checked)} />
                Show the next {AHEAD} sessions
              </label>
            )}
          </div>
        </div>
        <ReadLine
          candle={at !== null ? candles[at] : undefined}
          before={at !== null && at > 0 ? candles[at - 1].close : undefined}
          time={when}
          hint={`Point at the chart to read any ${spec.unit === "five minutes" || spec.unit === "15 minutes" ? "bar" : spec.unit}. On a phone, press and hold.`}
        />
        {isLoading ? (
          <Skeleton className="h-[380px] w-full md:h-[520px]" />
        ) : candles.length ? (
          <PriceCanvas
            candles={candles}
            mode={style}
            intraday={intraday}
            paths={extra?.paths}
            levels={extra?.levels}
            onRead={setAt}
            label={`${name} price and volume, ${rangeKey} range`}
          />
        ) : (
          <p className="hint py-16">There are no prices for this range. Try a longer one.</p>
        )}
      </div>

      <div className="c5" style={{ marginTop: 32 }}>
        {f ? (
          <>
            <p className="range-note">
              Over the next {f.horizonDays} sessions the model gives a range from <b>{fmt(f.bearTarget)}</b> to{" "}
              <b>{fmt(f.bullTarget)}</b>, with a middle path to <b>{fmt(f.baseTarget)}</b>. It is a range of what could
              happen, not a forecast.
            </p>
            <p className="cap mt-3">
              {f.source === "none"
                ? "Worked out from recent momentum and volatility."
                : `Worked out from ${f.modelViews.length > 1 ? "two AI models" : "one AI model"} and the shape of the chart.`}{" "}
              {!spec.fan && "It is drawn on ranges from 1M to 1Y. "}
              Not investment advice.
            </p>
          </>
        ) : (
          <p className="hint">The 30 session range needs about three months of daily prices.</p>
        )}
      </div>
      <dl className="c7 pairs" style={{ marginTop: 26 }}>
        <Pair name="1 month" value={<Change value={t?.return1M} digits={1} />} />
        <Pair name="20 day average" value={fmt(t?.sma20)} />
        <Pair name="3 months" value={<Change value={t?.return3M} digits={1} />} />
        <Pair name="50 day average" value={fmt(t?.sma50)} />
        <Pair name="6 months" value={<Change value={t?.return6M} digits={1} />} />
        <Pair name="200 day average" value={fmt(t?.sma200)} />
        <Pair name="RSI" value={fmt(t?.rsi14, 1)} />
        <Pair name="Resistance" value={fmt(t?.resistance)} />
        <Pair name="Swings in a year" value={t?.annualizedVolatility !== undefined ? `${fmt(t.annualizedVolatility, 0)}%` : "n/a"} />
        <Pair name="Support" value={fmt(t?.support)} />
      </dl>

      {f && (
        <div className="c12">
          <div className="row near pair">
            <div className="c5">
              <h3>Shape of the chart</h3>
              {shape ? (
                <>
                  <p className="call sm mt-3">{shape.shape}</p>
                  <p className="hint">{shape.expectation}</p>
                  <p className="cap mt-3">
                    {shape.description} {shape.confidence.charAt(0).toUpperCase() + shape.confidence.slice(1)} confidence.
                  </p>
                </>
              ) : (
                <p className="hint mt-2">No clear shape in the last 120 sessions.</p>
              )}
            </div>
            <div className="c7">
              <h3>Signals</h3>
              <ul className="signs">
                {f.patterns.map((p) => (
                  <li key={p.name}>
                    <span className={changeClass(p.signal === "bullish" ? 1 : p.signal === "bearish" ? -1 : 0)}>
                      <Tri value={p.signal === "bullish" ? 1 : p.signal === "bearish" ? -1 : 0} size={9} />
                    </span>
                    <b>{p.name}</b>
                    <span className="cap">{p.detail}</span>
                  </li>
                ))}
                {!f.patterns.length && <li className="hint">Nothing unusual in the averages, momentum or volume.</li>}
              </ul>
              {f.modelViews.length > 0 && (
                <>
                  <h3 className="mt-7">What the AI {f.modelViews.length > 1 ? "models see" : "model sees"}</h3>
                  {f.modelViews.map((m) => (
                    <p className="hint mt-2" key={m.model}>
                      <b className="font-medium text-ink">
                        {modelName(m.model)}: {fmtPct(m.baseReturnPct, true, 1)}
                      </b>{" "}
                      over {MODEL_SESSIONS} sessions, {Math.round(m.confidence * 100)}% confident.
                      {m.note !== a?.narrative && ` ${m.note}`}
                    </p>
                  ))}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function Pair({ name, value }: { name: string; value: React.ReactNode }) {
  return (
    <div>
      <dt>{name}</dt>
      <dd>{value}</dd>
    </div>
  );
}
