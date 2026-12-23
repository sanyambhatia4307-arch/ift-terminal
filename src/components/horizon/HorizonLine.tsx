"use client";

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Change } from "@/components/ui/change";
import { useWidth } from "@/hooks/use-width";
import { fmt, fmtTime } from "@/lib/format";
import { extent, gutter, labelSpot, linePath, PHONE, r1, scale, type Point } from "@/lib/horizon";
import { cn } from "@/lib/utils";
import type { Candle } from "@/types/market";

interface Geometry {
  /** y of the highest and lowest value, and the full height of the drawing */
  top: number;
  low: number;
  h: number;
}

export const TODAY_GEO: { wide: Geometry; phone: Geometry } = {
  wide: { top: 398, low: 582, h: 648 },
  phone: { top: 304, low: 454, h: 516 },
};
export const STRIP_GEO: { wide: Geometry; phone: Geometry } = {
  wide: { top: 22, low: 104, h: 150 },
  phone: { top: 16, low: 76, h: 122 },
};

/** The dot at the end of a horizon, or wherever the pointer is. */
export function Sun({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${r1(x)},${r1(y)})`}>
      <circle className="halo" r="13" />
      <circle className="dot" r="6.5" />
    </g>
  );
}

/** Names the previous close where nothing covers it, and carries its dotted line on over the ground. */
export function PrevClose({
  pts,
  level,
  width,
  text,
  avoid,
}: {
  pts: Point[];
  level: number;
  width: number;
  text: string;
  avoid?: [number, number, number, number];
}) {
  const id = `ground${useId().replace(/\W/g, "")}`;
  const g = gutter(width);
  const spot = labelSpot(pts, level, width - g, g, text.length * 6.4, avoid);
  return (
    <>
      <clipPath id={id}>
        <path d={`${linePath(pts)}L${width},${r1(pts[pts.length - 1][1])}V${r1(level + 60)}H0Z`} />
      </clipPath>
      <line className="prev under" x1="0" x2={width} y1={level} y2={level} clipPath={`url(#${id})`} />
      <text className={spot.ground ? "ax" : "onsky"} x={r1(spot.x)} y={r1(spot.y)} textAnchor="end">
        {text}
      </text>
    </>
  );
}

/** Keeps the pointer label inside the drawing. */
export function useTip(x: number, y: number, width: number, minY: number, on: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !on) return;
    const left = Math.max(8, Math.min(width - el.offsetWidth - 8, x - el.offsetWidth / 2));
    const top = Math.max(minY, y - el.offsetHeight - 20);
    el.style.transform = `translate(${Math.round(left)}px,${Math.round(top)}px)`;
  });
  return ref;
}

/** True only while the land makes its one entrance. */
export function useEntrance(ready: boolean): boolean {
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!ready) return;
    const id = setTimeout(() => setDone(true), 1200);
    return () => clearTimeout(id);
  }, [ready]);
  return ready && !done;
}

/** Pointer, touch and arrow-key reading over a row of points. */
export function useScrub(xs: number[]) {
  const [at, setAt] = useState<number | null>(null);
  const n = xs.length;
  const nearest = (px: number) => {
    let best = 0;
    let bd = Infinity;
    for (let i = 0; i < n; i++) {
      const d = Math.abs(xs[i] - px);
      if (d < bd) {
        bd = d;
        best = i;
      }
    }
    return best;
  };
  const read = (e: React.PointerEvent<HTMLElement> | React.MouseEvent<HTMLElement>) => {
    if (!n) return;
    setAt(nearest(e.clientX - e.currentTarget.getBoundingClientRect().left));
  };
  return {
    at: at !== null && at < n ? at : null,
    props: {
      onPointerMove: read,
      onClick: read,
      onPointerLeave: () => setAt(null),
      onBlur: () => setAt(null),
      onKeyDown: (e: React.KeyboardEvent) => {
        const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (step && n) {
          e.preventDefault();
          setAt((c) => Math.max(0, Math.min(n - 1, (c ?? n - 1) + step)));
        } else if (e.key === "Escape") setAt(null);
      },
    },
  };
}

/** Whole hours that fall inside the drawing, spaced so labels never touch. */
function hourTicks(start: number, end: number, X: (t: number) => number, width: number) {
  const first = Math.ceil((start + 19800) / 3600);
  const last = Math.floor((end + 19800) / 3600);
  const perHour = X(start + 3600) - X(start);
  const step = [1, 2, 3, 4, 6, 8, 12].find((s) => s * perHour >= 84) ?? 24;
  const out: Array<{ x: number; text: string }> = [];
  for (let h = first; h <= last; h++) {
    if ((h % 24) % step !== 0) continue;
    const x = X(h * 3600 - 19800);
    if (x > 26 && x < width - 60) out.push({ x, text: `${h % 24}:00` });
  }
  return out;
}

/**
 * One day of prices drawn as the edge between sky and ground. The previous
 * close is the dotted line; the dot sits at the latest price and follows the
 * pointer, a finger or the arrow keys.
 */
export function HorizonLine({
  candles,
  prev,
  geo,
  session = false,
  prevLabel,
  lowLabel = false,
  hours = false,
  tipMinY = 76,
  label,
  digits = 2,
}: {
  candles: Candle[];
  prev?: number;
  geo: { wide: Geometry; phone: Geometry };
  /** Spread the line over the NSE day, so the dot travels across as it trades */
  session?: boolean;
  prevLabel?: string;
  lowLabel?: boolean;
  hours?: boolean;
  tipMinY?: number;
  label: string;
  digits?: number;
}) {
  const [ref, w] = useWidth();
  const n = candles.length;
  const ready = n > 1 && w > 0;
  const enter = useEntrance(ready);

  const d = useMemo(() => {
    if (!ready) return null;
    const phone = w <= PHONE;
    const { top, low, h } = phone ? geo.phone : geo.wide;
    const start = candles[0].time;
    const end = candles[n - 1].time;
    // Yahoo's last candle starts at 15:25 (5 minute) or 15:15 (15 minute).
    const full = session && end - start < 21_000 ? start + 22_200 : end;
    const closes = candles.map((c) => c.close);
    const [lo, hi] = extent(prev ? [...closes, prev] : closes);
    const X = scale(start, full, 0, w - gutter(w));
    const Y = scale(lo, hi === lo ? lo + 1 : hi, low, top);
    const pts = candles.map((c) => [X(c.time), Y(c.close)] as Point);
    const line = `${linePath(pts)}L${w},${r1(pts[n - 1][1])}`;
    let li = 0;
    candles.forEach((c, i) => {
      if (c.low < candles[li].low) li = i;
    });
    return {
      h, pts, line, lowAt: li,
      lowX: Math.max(70, Math.min(w - 90, pts[li][0])),
      lowY: Math.max(pts[li][1] + 26, low + 24),
      xs: pts.map((p) => p[0]),
      prevY: prev ? r1(Y(prev)) : null,
      ticks: hours ? hourTicks(start, full, X, w) : [],
    };
  }, [ready, w, n, candles, prev, geo, session, hours]);

  const { at, props } = useScrub(d?.xs ?? []);
  const i = at ?? n - 1;
  const [x, y] = d ? d.pts[i] : [0, 0];
  const tip = useTip(x, y, w, tipMinY, at !== null);

  return (
    <div
      ref={ref}
      className={cn("hz", enter && "enter")}
      tabIndex={d ? 0 : -1}
      role="slider"
      aria-label={`${label}. Use the arrow keys to read values.`}
      aria-valuemin={0}
      aria-valuemax={Math.max(0, n - 1)}
      aria-valuenow={Math.max(0, i)}
      aria-valuetext={d ? `${fmt(candles[i].close, digits)} at ${fmtTime(candles[i].time)}` : "Loading"}
      {...props}
    >
      {d && (
        <svg width={w} height={d.h}>
          {d.prevY !== null && <line className="prev" x1="0" x2={w} y1={d.prevY} y2={d.prevY} />}
          <g className="land">
            <path className="ridge" d={`${d.line}V${d.h + 200}H0Z`} />
            <path className="rim" d={d.line} />
            {d.prevY !== null && prevLabel && (
              <PrevClose
                pts={d.pts}
                level={d.prevY}
                width={w}
                text={`${prevLabel} ${fmt(prev, digits)}`}
                avoid={lowLabel ? [d.lowX - 60, d.lowX + 60, d.lowY - 16, d.lowY + 6] : undefined}
              />
            )}
            {lowLabel && (
              <text
                className="ax"
                x={r1(d.lowX)}
                y={r1(d.lowY)}
                textAnchor="middle"
                style={{ fill: "var(--ink)" }}
              >
                Low {fmt(candles[d.lowAt].low, digits)}
              </text>
            )}
            {d.ticks.map((t) => (
              <text key={t.text + t.x} className="ax" x={r1(t.x)} y={d.h - 6} textAnchor="middle">
                {t.text}
              </text>
            ))}
            <Sun x={x} y={y} />
          </g>
        </svg>
      )}
      <div ref={tip} className={cn("tip", at !== null && d && "on")}>
        {d && at !== null && (
          <>
            <b>{fmt(candles[at].close, digits)}</b>
            <br />
            {fmtTime(candles[at].time)} {prev ? <Change value={(candles[at].close / prev - 1) * 100} /> : null}
          </>
        )}
      </div>
    </div>
  );
}
