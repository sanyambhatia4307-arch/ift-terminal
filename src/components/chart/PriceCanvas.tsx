"use client";

import {
  CandlestickSeries,
  ColorType,
  createChart,
  HistogramSeries,
  LineSeries,
  LineStyle,
  type IChartApi,
  type UTCTimestamp,
} from "lightweight-charts";
import { useEffect, useRef } from "react";
import { Change } from "@/components/ui/change";
import { fmt, fmtDate, fmtTime, fmtVolume } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Candle } from "@/types/market";

export type Tone = "up" | "down" | "quiet" | "ink" | "blue";

export interface Level {
  price: number;
  label: string;
  tone?: Tone;
  /** Drawn solid and a little thicker */
  strong?: boolean;
}

export interface Path {
  points: Array<{ time: number; value: number }>;
  tone?: Tone;
  width?: 1 | 2 | 3;
  dashed?: boolean;
  /** Shown on the price axis beside its last value */
  label?: string;
  /** Leave the price axis as it is, even if this line runs outside it */
  loose?: boolean;
}

const TONES: Record<Tone, [string, string]> = {
  up: ["--up", "#0b7a50"],
  down: ["--down", "#bf343c"],
  quiet: ["--field", "#8a94a6"],
  ink: ["--second", "#505a70"],
  blue: ["--bar", "#29436b"],
};

/** Candles or a line, with volume, levels and extra paths. Reads out the bar under the pointer. */
export function PriceCanvas({
  candles,
  mode = "candles",
  intraday = false,
  volume = true,
  levels,
  paths,
  onRead,
  label,
  className,
}: {
  candles: Candle[];
  mode?: "candles" | "line";
  intraday?: boolean;
  volume?: boolean;
  levels?: Level[];
  paths?: Path[];
  onRead?: (index: number | null) => void;
  label: string;
  className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const read = useRef(onRead);
  read.current = onRead;

  useEffect(() => {
    const el = box.current;
    if (!el || candles.length === 0) return;
    const css = getComputedStyle(document.documentElement);
    const colour = (t: Tone) => css.getPropertyValue(TONES[t][0]).trim() || TONES[t][1];
    const phone = innerWidth <= 820;

    const chart: IChartApi = createChart(el, {
      autoSize: true,
      localization: {
        locale: "en-IN",
        priceFormatter: (p: number) => fmt(p),
        timeFormatter: (t: number) => (intraday ? `${fmtDate(t)}, ${fmtTime(t)}` : fmtDate(t)),
      },
      layout: {
        background: { type: ColorType.Solid, color: "transparent" },
        textColor: colour("ink"),
        fontFamily: getComputedStyle(document.body).fontFamily,
        fontSize: phone ? 12 : 13,
        attributionLogo: false,
      },
      grid: { vertLines: { visible: false }, horzLines: { color: "#e3e8ee" } },
      rightPriceScale: { borderVisible: false, scaleMargins: { top: 0.06, bottom: volume ? 0.24 : 0.08 } },
      timeScale: {
        borderVisible: false,
        timeVisible: intraday,
        secondsVisible: false,
        // Labels here are five letters at most. The default leaves room for eight and skips months.
        tickMarkMaxCharacterLength: 5,
        rightOffset: Math.max(1, Math.round(candles.length / 60)),
        ...(intraday ? { tickMarkFormatter: (t: number, kind: number) => (kind < 3 ? null : fmtTime(t)) } : {}),
      },
      crosshair: {
        mode: 0,
        vertLine: { color: colour("quiet"), style: LineStyle.Dotted, labelBackgroundColor: "#121a2b" },
        horzLine: { color: colour("quiet"), style: LineStyle.Dotted, labelBackgroundColor: "#121a2b" },
      },
      // The wheel and a vertical swipe belong to the page.
      handleScroll: { mouseWheel: false, vertTouchDrag: false },
      handleScale: { mouseWheel: false },
    });

    const at = (t: number) => t as UTCTimestamp;
    const main =
      mode === "candles"
        ? chart.addSeries(CandlestickSeries, {
            upColor: colour("up"),
            downColor: colour("down"),
            wickUpColor: colour("up"),
            wickDownColor: colour("down"),
            borderVisible: false,
            priceLineVisible: false,
          })
        : chart.addSeries(LineSeries, { color: colour("blue"), lineWidth: 2, priceLineVisible: false });
    if (mode === "candles") {
      main.setData(candles.map((c) => ({ time: at(c.time), open: c.open, high: c.high, low: c.low, close: c.close })));
    } else {
      main.setData(candles.map((c) => ({ time: at(c.time), value: c.close })));
    }

    if (volume && candles.some((c) => (c.volume ?? 0) > 0)) {
      const bars = chart.addSeries(HistogramSeries, {
        priceScaleId: "volume",
        color: "#ccd3dd",
        priceLineVisible: false,
        lastValueVisible: false,
      });
      chart.priceScale("volume").applyOptions({ scaleMargins: { top: 0.84, bottom: 0 } });
      bars.setData(candles.map((c) => ({ time: at(c.time), value: c.volume ?? 0 })));
    }

    for (const p of paths ?? []) {
      const s = chart.addSeries(LineSeries, {
        color: colour(p.tone ?? "quiet"),
        lineWidth: p.width ?? 1,
        lineStyle: p.dashed ? LineStyle.Dashed : LineStyle.Solid,
        priceLineVisible: false,
        lastValueVisible: !!p.label,
        title: phone ? "" : (p.label ?? ""),
        crosshairMarkerVisible: false,
        ...(p.loose ? { autoscaleInfoProvider: () => null } : {}),
      });
      s.setData(p.points.map((q) => ({ time: at(q.time), value: q.value })));
    }

    for (const l of levels ?? []) {
      main.createPriceLine({
        price: l.price,
        color: colour(l.tone ?? "ink"),
        lineWidth: l.strong ? 2 : 1,
        lineStyle: l.strong ? LineStyle.Solid : LineStyle.Dashed,
        axisLabelVisible: true,
        title: phone ? "" : l.label,
      });
    }

    const index = new Map(candles.map((c, i) => [c.time, i]));
    chart.subscribeCrosshairMove((e) => read.current?.(e.time === undefined ? null : (index.get(e.time as number) ?? null)));
    // Everything in view, with a little room on the left so the first time label is not cut.
    const points = new Set([...candles.map((c) => c.time), ...(paths ?? []).flatMap((p) => p.points.map((q) => q.time))]).size;
    chart.timeScale().setVisibleLogicalRange({
      from: (-points * 18) / Math.max(120, el.clientWidth - 64),
      to: points - 1 + Math.max(1, Math.round(points / 60)),
    });
    return () => chart.remove();
  }, [candles, mode, intraday, volume, levels, paths]);

  return <div ref={box} role="img" aria-label={label} className={cn("h-[380px] w-full md:h-[520px]", className)} />;
}

/** What the pointer is on, or how to read the chart. */
export function ReadLine({
  candle,
  before,
  time,
  hint,
}: {
  candle?: Candle;
  /** Close of the bar before it */
  before?: number;
  time: (t: number) => string;
  hint: string;
}) {
  if (!candle) return <p className="read-line">{hint}</p>;
  const pct = before ? (candle.close / before - 1) * 100 : undefined;
  return (
    <p className="read-line">
      <b>{time(candle.time)}</b>
      <span>
        Open <b>{fmt(candle.open)}</b>
      </span>
      <span>
        High <b>{fmt(candle.high)}</b>
      </span>
      <span>
        Low <b>{fmt(candle.low)}</b>
      </span>
      <span>
        Close <b>{fmt(candle.close)}</b>
      </span>
      {pct !== undefined && <Change value={pct} />}
      {candle.volume ? (
        <span>
          Volume <b>{fmtVolume(candle.volume)}</b>
        </span>
      ) : null}
    </p>
  );
}
