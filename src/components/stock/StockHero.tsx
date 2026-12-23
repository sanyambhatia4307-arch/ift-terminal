"use client";

import { useEffect, useMemo } from "react";
import { PrevClose, Sun, useEntrance, useScrub, useTip } from "@/components/horizon/HorizonLine";
import { AHEAD, RANGE_OPTIONS, rangeOf, type RangeKey } from "@/components/stock/ranges";
import { changeWords } from "@/components/ui/change";
import { FlashValue } from "@/components/ui/flash";
import { Icon, Tri } from "@/components/ui/icon";
import { Seg } from "@/components/ui/seg";
import { useChart, useForecast, useQuote } from "@/hooks/queries";
import { useWidth } from "@/hooks/use-width";
import { isIndex } from "@/lib/data/index-symbols";
import { direction, fmt, fmtChange, fmtDate, fmtDay, fmtMonth, fmtTime, fmtVolume, fmtYear } from "@/lib/format";
import { extent, gutter, linePath, PHONE, r1, scale, type Point } from "@/lib/horizon";
import { companyName, indexLabel } from "@/lib/names";
import { cn } from "@/lib/utils";
import { useRecent } from "@/stores/recent";
import { useWatchlist } from "@/stores/watchlist";
import type { ForecastResult } from "@/lib/analysis/forecast";
import type { Candle } from "@/types/market";

/** On a wide screen the line lies behind the text, on a phone it comes after it. See .sky-stock. */
const GEO = { wide: { top: 404, low: 600, h: 658 }, phone: { top: 46, low: 186, h: 248 } };
/** Height of the phone's flag, three lines of text */
const FLAG = 66;

export function displayName(symbol: string, name?: string): string {
  return isIndex(symbol) ? indexLabel(symbol) : companyName(symbol, name);
}

/** Labels under the line: hours, days, months or years, spaced so they never touch. */
function dateTicks(key: RangeKey, candles: Candle[], X: (i: number) => number, right: number, phone: boolean) {
  const label = (t: number) =>
    key === "1D"
      ? `${Number(fmtTime(t).slice(0, 2))}:00`
      : key === "5D" || key === "1M"
        ? fmtDay(t)
        : key === "5Y" || key === "Max"
          ? fmtYear(t)
          : fmtMonth(t);
  const marks: Array<{ x: number; text: string }> = [];
  let seen = label(candles[0].time);
  candles.forEach((c, i) => {
    const k = label(c.time);
    if (k === seen) return;
    seen = k;
    const month = key === "3M" || key === "6M" || key === "1Y";
    marks.push({ x: X(i), text: month && k === "Jan" ? fmtYear(c.time) : k });
  });
  const inside = marks.filter((m) => m.x > 26 && m.x < right);
  const most = Math.max(2, Math.floor(right / (phone ? 62 : 118)));
  const step = Math.ceil(inside.length / most);
  return inside.filter((_, i) => i % step === 0);
}

function Horizon({
  name,
  rangeKey,
  candles,
  prev,
  forecast,
  empty,
}: {
  name: string;
  rangeKey: RangeKey;
  candles: Candle[];
  prev?: number;
  forecast?: ForecastResult;
  /** What to say when there is no line to draw. Left out while it loads. */
  empty?: string;
}) {
  const [ref, w] = useWidth();
  const n = candles.length;
  const ready = n > 1 && w > 0;
  const enter = useEntrance(ready);
  const day = rangeKey === "1D";

  const d = useMemo(() => {
    if (!ready) return null;
    const phone = w <= PHONE;
    const { top, low, h } = phone ? GEO.phone : GEO.wide;
    const g = gutter(w);
    const proj = forecast?.projection ?? [];
    const tx = proj.length ? w * (phone ? 0.6 : 0.74) : w - g;
    const closes = candles.map((c) => c.close);
    const [lo, hi] = extent([...closes, ...proj.flatMap((p) => [p.bull, p.bear]), ...(day && prev ? [prev] : [])]);
    const Y = scale(lo, hi === lo ? lo + 1 : hi, low, top);
    const X = scale(0, n - 1, 0, tx);
    const PX = scale(0, proj.length, tx, w);
    const pts = closes.map((v, i) => [X(i), Y(v)] as Point);
    const y0 = pts[n - 1][1];
    const line = linePath(pts) + (proj.length ? "" : `L${w},${r1(y0)}`);
    const tail = (k: "bull" | "base" | "bear") => proj.map((p, i) => `L${r1(PX(i + 1))},${r1(Y(p[k]))}`).join("");
    const fan = (k: "bull" | "base" | "bear") => `M${r1(tx)},${r1(y0)}${tail(k)}`;

    // The three labels keep their order and never sit on each other.
    const edge = Math.max(0, Math.min(proj.length - 1, Math.floor(proj.length * (1 - g / (w - tx)))));
    let flags: { high: number; mid: number; low: number } | null = null;
    if (proj.length && phone) {
      // One flag for all three, under the cone when there is room, else above it, else on it.
      const near = proj.filter((_, i) => PX(i + 1) >= w - g - 120);
      const under = Math.max(...near.map((p) => Y(p.bear))) + 12;
      const above = Math.min(...near.map((p) => Y(p.bull))) - 12 - FLAG;
      const y = under + FLAG <= h - 34 ? under : above >= top - 14 ? above : Y(proj[edge].base) - FLAG / 2;
      flags = { high: y, mid: y, low: y };
    } else if (proj.length) {
      let mid = Y(proj[edge].base) - 34;
      let high = Math.min(Y(proj[edge].bull) - 34, mid - 31);
      let bottom = Math.max(Y(proj[Math.floor(proj.length * 0.6)].bear) + 12, mid + 31);
      const over = bottom - (h - 60);
      if (over > 0) {
        bottom -= over;
        mid = Math.min(mid, bottom - 31);
        high = Math.min(high, mid - 31);
      }
      flags = { high, mid, low: bottom };
    }
    return {
      phone, g, h, tx, y0, line, proj, flags,
      dot: pts[n - 1],
      pts: [...pts, ...proj.map((p, i) => [PX(i + 1), Y(p.base)] as Point)],
      xs: [...pts.map((p) => p[0]), ...proj.map((_, i) => PX(i + 1))],
      fans: proj.length ? { bull: fan("bull"), base: fan("base"), bear: fan("bear") } : null,
      prevY: day && prev ? r1(Y(prev)) : null,
      ticks: dateTicks(rangeKey, candles, X, tx - (proj.length ? 58 : day ? 8 : 40), phone),
    };
  }, [ready, w, n, candles, prev, forecast, rangeKey, day]);

  const { at, props } = useScrub(d?.xs ?? []);
  const future = at !== null && at >= n;
  const [x, y] = d ? d.pts[at ?? n - 1] : [0, 0];
  const tip = useTip(x, y, w, d?.phone ? -34 : 76, at !== null);
  const p = future && d ? d.proj[at - n] : null;
  const when = (t: number) => (day ? fmtTime(t) : rangeKey === "5D" ? `${fmtDay(t)}, ${fmtTime(t)}` : fmtDate(t));
  const closeText = (i: number) => `${fmt(candles[i].close)}, ${when(candles[i].time)}`;
  const aheadText = (i: number) => `${i} ${i === 1 ? "session" : "sessions"} ahead`;

  return (
    <div
      ref={ref}
      className={cn("hz", enter && "enter")}
      tabIndex={d ? 0 : -1}
      role="slider"
      aria-label={`${name} price, ${rangeKey} range. Use the arrow keys to read values.`}
      aria-valuemin={0}
      aria-valuemax={Math.max(0, (d?.pts.length ?? 1) - 1)}
      aria-valuenow={Math.max(0, at ?? n - 1)}
      aria-valuetext={
        !d ? (empty ?? "Loading") : p && at !== null ? `${fmt(p.bear)} to ${fmt(p.bull)}, ${aheadText(at - n + 1)}` : closeText(at ?? n - 1)
      }
      {...props}
    >
      {d && (
        <svg width={w} height={d.h}>
          <defs>
            <linearGradient id="fan-fade" gradientUnits="userSpaceOnUse" x1={d.tx} x2={w}>
              <stop stopColor="#fff3e0" />
              <stop offset="1" stopColor="#fff3e0" stopOpacity=".15" />
            </linearGradient>
          </defs>
          {d.prevY !== null && <line className="prev" x1="0" x2={w} y1={d.prevY} y2={d.prevY} />}
          <g className="land">
            {d.fans && (
              <>
                <path className="ridge" fillOpacity=".2" d={`${d.fans.bull}V${d.h + 200}H${r1(d.tx)}Z`} />
                <path className="ridge" fillOpacity=".34" d={`${d.fans.base}V${d.h + 200}H${r1(d.tx)}Z`} />
                <path className="ridge" d={`${d.fans.bear}V${d.h + 200}H${r1(d.tx)}Z`} />
              </>
            )}
            <path className="ridge" d={`${d.line}V${d.h + 200}H0Z`} />
            {d.fans && (
              <>
                <path className="fan" stroke="url(#fan-fade)" d={d.fans.bull} />
                <path className="fan" stroke="url(#fan-fade)" d={d.fans.base} />
                <path className="fan" stroke="#505a70" strokeOpacity=".55" d={d.fans.bear} />
              </>
            )}
            <path className="rim" d={d.line} />
            {d.prevY !== null && <PrevClose pts={d.pts} level={d.prevY} width={w} text={`Previous close ${fmt(prev)}`} />}
            {d.ticks.map((t) => (
              <text key={t.text + t.x} className="ax" x={r1(t.x)} y={d.h - 8} textAnchor="middle">
                {t.text}
              </text>
            ))}
            {d.fans && (
              <>
                <text className="ax" x={d.tx} y={d.h - 8} textAnchor="middle" style={{ fill: "var(--ink)" }}>
                  Today
                </text>
                <text className="ax" x={w - d.g} y={d.h - 8} textAnchor="end">
                  In {AHEAD} sessions{d.phone ? "" : ", wider scale"}
                </text>
              </>
            )}
            <Sun x={x} y={y} />
          </g>
        </svg>
      )}
      {!ready && empty && (
        <p className="noline">
          <span className="wrap">{empty}</span>
        </p>
      )}
      {d?.flags && forecast && !future && (
        <div className="fade" aria-hidden>
          <span className="flag" style={{ right: d.g, top: r1(d.flags.high) }}>
            High<b>{fmt(forecast.bullTarget)}</b>
            {d.phone && (
              <>
                <br />
                Middle<b>{fmt(forecast.baseTarget)}</b>
                <br />
                Low<b>{fmt(forecast.bearTarget)}</b>
              </>
            )}
          </span>
          {!d.phone && (
            <>
              <span className="flag" style={{ right: d.g, top: r1(d.flags.mid) }}>
                Middle<b>{fmt(forecast.baseTarget)}</b>
              </span>
              <span className="flag" style={{ right: d.g, top: r1(d.flags.low) }}>
                Low<b>{fmt(forecast.bearTarget)}</b>
              </span>
            </>
          )}
        </div>
      )}
      <div ref={tip} className={cn("tip", at !== null && d && "on")}>
        {at !== null && d && (
          p ? (
            <>
              <b>
                {fmt(p.bear)} to {fmt(p.bull)}
              </b>
              <br />
              Middle {fmt(p.base)}, {aheadText(at - n + 1)}
            </>
          ) : (
            <>
              <b>{fmt(candles[at].close)}</b>
              <br />
              {when(candles[at].time)}
            </>
          )
        )}
      </div>
    </div>
  );
}

function FollowButton({ symbol }: { symbol: string }) {
  const on = useWatchlist((s) => s.symbols.includes(symbol));
  const add = useWatchlist((s) => s.add);
  const remove = useWatchlist((s) => s.remove);
  return (
    <button type="button" className="follow" aria-pressed={on} onClick={() => (on ? remove(symbol) : add(symbol))}>
      <Icon name={on ? "check" : "plus"} size={18} />
      {on ? "Following" : "Follow"}
    </button>
  );
}

/** Name, price and the chosen range as a horizon, with what could come next to its right. */
export function StockHero({
  symbol,
  rangeKey,
  onRange,
}: {
  symbol: string;
  rangeKey: RangeKey;
  onRange: (r: RangeKey) => void;
}) {
  const { data: q, isError } = useQuote(symbol);
  const spec = rangeOf(rangeKey);
  const { data: chart, isError: noChart } = useChart(symbol, spec.range, spec.interval);
  const { data: forecast } = useForecast(symbol, AHEAD, spec.fan);
  const visit = useRecent((s) => s.visit);
  const name = displayName(symbol, q?.name);
  // Rupees go without saying, and an index has points.
  const unit = !q || q.currency === "INR" || isIndex(symbol) ? "" : q.currency === "USD" ? "US dollars" : q.currency;
  const empty = noChart
    ? "The price history did not load. Choose another range, or try again in a minute."
    : chart && chart.candles.length < 2
      ? "The feed has no price history for this range. Try another one."
      : undefined;

  useEffect(() => {
    if (q?.name) visit({ symbol, name: displayName(symbol, q.name) });
  }, [symbol, q?.name, visit]);

  return (
    <section className="sky sky-stock" aria-label={name}>
      <div className="wrap say">
        <div className="stockhead">
          <div className="min-w-0">
            <div className="ttl">
              <h1>
                {name}
                {q && name.toUpperCase() !== symbol && <span className="sym">{symbol}</span>}
              </h1>
              <FollowButton symbol={symbol} />
            </div>
            {q ? (
              <>
                <p className="big">
                  <FlashValue value={q.last}>{fmt(q.last)}</FlashValue>
                  {unit && <span className="unit">{unit}</span>}
                </p>
                <p className="move">
                  <span className={direction(q.changePercent)}>
                    <Tri value={q.changePercent} size={11} />
                    {fmtChange(q.change)}
                  </span>
                  , {changeWords(q.changePercent)} since the previous close
                </p>
              </>
            ) : isError ? (
              <p className="move mt-4 max-w-[34em]">
                There is no price for {symbol}. Check the symbol, or search for the company by name.
              </p>
            ) : (
              <>
                <p className="big" aria-label="Loading">
                  <span className="wait h-[.8em] w-[4.2em] max-w-full" />
                </p>
                <p className="move">
                  <span className="wait h-[1.3em] w-[15em] max-w-full" />
                </p>
              </>
            )}
          </div>
          <div>
            <dl className="stats">
              <dt>Day range</dt>
              <dd>{q ? `${fmt(q.low)} to ${fmt(q.high)}` : "n/a"}</dd>
              <dt>52 week range</dt>
              <dd>{q ? `${fmt(q.yearLow)} to ${fmt(q.yearHigh)}` : "n/a"}</dd>
              {q?.volume ? (
                <>
                  <dt>Volume</dt>
                  <dd>
                    {fmtVolume(q.volume)}
                    {q.exchange === "NSE" ? " shares" : ""}
                  </dd>
                </>
              ) : (
                <>
                  <dt>Previous close</dt>
                  <dd>{fmt(q?.previousClose)}</dd>
                </>
              )}
              <dt>Last trade</dt>
              <dd>{q?.asOf ? `${fmtDay(q.asOf)}, ${fmtTime(q.asOf)}` : "n/a"}</dd>
            </dl>
            <div className="sideseg">
              <Seg label="Range" options={RANGE_OPTIONS} value={rangeKey} onChange={onRange} />
            </div>
          </div>
        </div>
      </div>
      <Horizon
        name={name}
        rangeKey={rangeKey}
        candles={chart?.candles ?? []}
        prev={q?.previousClose ?? chart?.previousClose}
        forecast={spec.fan ? forecast : undefined}
        empty={empty}
      />
    </section>
  );
}
