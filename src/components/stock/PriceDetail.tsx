"use client";

import { useEffect, useMemo, useState } from "react";
import { PriceCanvas, ReadLine, type Level, type Path } from "@/components/chart/PriceCanvas";
import { AHEAD, RANGE_OPTIONS, rangeOf, type RangeKey } from "@/components/stock/ranges";
import { Change } from "@/components/ui/change";
import { Tri } from "@/components/ui/icon";
import { Seg } from "@/components/ui/seg";
import { Skeleton } from "@/components/ui/skeleton";
import { useAnalysis, useChart, useForecast } from "@/hooks/queries";
import { changeClass, fmt, fmtDate, fmtDay, fmtPct, fmtTime } from "@/lib/format";
import type { ForecastResult } from "@/lib/analysis/forecast";
import type { Candle } from "@/types/market";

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

/** Sessions the trend lines run on past today. */
const RUN_ON = 21;

function drawing(f: ForecastResult, candles: Candle[]) {
  const now = candles.length - 1;
  const { time: lastTime, close: lastClose } = candles[now];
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
  // On a short range the lines begin at the first candle shown.
  const end = f.projection.filter((p) => p.time > lastTime)[RUN_ON];
  for (const rail of [f.shape?.resistance, f.shape?.support]) {
    if (!rail || !end) continue;
    const from = Math.max(0, now - rail.from);
    paths.push({
      points: [
        { time: candles[from].time, value: rail.now - rail.step * (now - from) },
        { time: end.time, value: rail.now + rail.step * (RUN_ON + 1) },
      ],
      tone: "ink",
      loose: true,
    });
  }
  const s = f.shape;
  const levels: Level[] =
    s?.breakoutLevel && !s.passed
      ? [{ price: s.breakoutLevel, label: `Watch for a close ${s.breakoutDirection === "up" ? "above" : "below"}` }]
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
  const { data: chart, isLoading, isError } = useChart(symbol, spec.range, spec.interval);
  const { data: f, isLoading: working, error } = useForecast(symbol, AHEAD);
  const { data: a, isLoading: reading } = useAnalysis(symbol);
  const [style, setStyle] = useState<"candles" | "line">("candles");
  const [ahead, setAhead] = useState(true);
  const [at, setAt] = useState<number | null>(null);
  useEffect(() => setAt(null), [symbol, rangeKey]);

  const candles = useMemo(() => chart?.candles ?? [], [chart]);
  const intraday = rangeKey === "1D" || rangeKey === "5D";
  const extra = useMemo(
    () => (f && candles.length > 1 && spec.fan && ahead ? drawing(f, candles) : null),
    [f, candles, spec.fan, ahead]
  );
  const when = (t: number) => (rangeKey === "1D" ? fmtTime(t) : intraday ? `${fmtDay(t)}, ${fmtTime(t)}` : fmtDate(t));
  const t = a?.technicals;
  const shape = f?.shape;
  const facts: Array<[name: string, value: React.ReactNode]> = [
    ["1 month", <Change key="1m" value={t?.return1M} digits={1} />],
    ["20 day average", fmt(t?.sma20)],
    ["3 months", <Change key="3m" value={t?.return3M} digits={1} />],
    ["50 day average", fmt(t?.sma50)],
    ["6 months", <Change key="6m" value={t?.return6M} digits={1} />],
    ["200 day average", fmt(t?.sma200)],
    ["RSI", fmt(t?.rsi14, 1)],
    ["Resistance", fmt(t?.resistance)],
    ["Swings in a year", t?.annualizedVolatility !== undefined ? `${fmt(t.annualizedVolatility, 0)}%` : "n/a"],
    ["Support", fmt(t?.support)],
  ];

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
          before={at ? candles[at - 1]?.close : undefined}
          time={when}
          hint={`Point at the chart to read any ${spec.unit === "five minutes" || spec.unit === "15 minutes" ? "bar" : spec.unit}. On a phone, press and hold.`}
        />
        {isLoading ? (
          <Skeleton className="h-[380px] w-full md:h-[520px]" />
        ) : candles.length > 1 ? (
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
          <p className="hint py-16">
            {isError
              ? "The price history did not load. Choose another range, or try again in a minute."
              : "The feed has no price history for this range. Try another one."}
          </p>
        )}
      </div>

      <div className="c5" style={{ marginTop: 32 }}>
        {f ? (
          <>
            <p className="range-note">
              Over the next {f.horizonDays} sessions the model gives a range from <b>{fmt(f.bearTarget)}</b> (
              {fmtPct(f.bearPct, true, 1)}) to <b>{fmt(f.bullTarget)}</b> ({fmtPct(f.bullPct, true, 1)}), with a middle
              path to <b>{fmt(f.baseTarget)}</b> ({fmtPct(f.basePct, true, 1)}). It is a range of what could happen, not a
              forecast, and the price can end above or below it.
            </p>
            <p className="cap mt-3">
              {f.source === "none"
                ? "Worked out from recent momentum and volatility."
                : `Worked out from ${f.modelViews.length > 1 ? "two AI models" : "one AI model"} and the shape of the chart.`}{" "}
              {!spec.fan && "It is drawn on ranges from 1M to 1Y. "}
              Not investment advice.
            </p>
          </>
        ) : working ? (
          <>
            <Skeleton className="h-6 w-full" />
            <Skeleton className="mt-3 h-6 w-4/5" />
            <Skeleton className="mt-6 h-4 w-3/5" />
          </>
        ) : (
          <p className="hint">
            {error?.message.startsWith("Insufficient")
              ? "The range for the next 30 sessions needs about three months of daily prices."
              : "The range for the next 30 sessions did not load. Reload the page to try again."}
          </p>
        )}
      </div>
      <dl className="c7 pairs" style={{ marginTop: 26 }}>
        {facts.map(([name, value]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{reading ? <Skeleton className="h-4 w-16" /> : value}</dd>
          </div>
        ))}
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
                      over {MODEL_SESSIONS} sessions
                      {m.confidence ? `, and it calls itself ${Math.round(m.confidence * 100)}% sure` : ""}.
                      {m.note && m.note !== a?.narrative && ` ${m.note}`}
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
