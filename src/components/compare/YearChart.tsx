"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import type { Year } from "@/components/compare/year";
import { useScrub } from "@/components/horizon/HorizonLine";
import { Change } from "@/components/ui/change";
import { useWidth } from "@/hooks/use-width";
import { changeClass, fmt, fmtDate, fmtMonth, fmtPct, fmtYear } from "@/lib/format";
import { extent, linePath, r1, scale, type Point } from "@/lib/horizon";
import { cn } from "@/lib/utils";

const STEPS = [5, 10, 20, 25, 50, 100, 200, 500, 1000];
const LEFT = 42;
const GAP = 22;

/** Moves labels down, then back up from the floor, until none of them touch. */
function spread(ys: number[], top: number, floor: number): number[] {
  const order = ys.map((y, i) => ({ y, i })).sort((a, b) => a.y - b.y);
  order.forEach((o, k) => (o.y = Math.max(o.y, k ? order[k - 1].y + GAP : top)));
  for (let k = order.length - 1, limit = floor; k >= 0; k--, limit -= GAP) order[k].y = Math.min(order[k].y, limit);
  const out: number[] = [];
  for (const o of order) out[o.i] = o.y;
  return out;
}

/** A year of prices with every stock starting at 100, names at the line ends. */
export function YearChart({ year }: { year: Year }) {
  const [ref, w] = useWidth();
  const { days, lines } = year;
  const n = days.length;

  const d = useMemo(() => {
    if (!w || n < 2) return null;
    const small = w <= 620;
    const h = small ? 320 : 430;
    const top = 16;
    const low = h - 36;
    const names = lines.map((l) => (l.short.length <= (small ? 11 : 18) ? l.short : l.symbol));
    const right = w - (Math.max(...names.map((t) => t.length)) * 8 + 26 + (small ? 0 : 66));
    const [lo, hi] = extent([100, ...lines.flatMap((l) => l.values)]);
    const X = scale(0, n - 1, LEFT, right);
    const Y = scale(lo, hi, low, top);
    const step = STEPS.find((s) => (hi - lo) / s <= 5) ?? 2000;
    const ticks: number[] = [];
    for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) if (v !== 100 && Math.abs(Y(v) - Y(100)) > 16) ticks.push(v);

    const months: Array<{ x: number; text: string }> = [];
    days.forEach((t, i) => {
      if (!i || fmtMonth(t) === fmtMonth(days[i - 1])) return;
      const x = X(i);
      const text = fmtMonth(t) === "Jan" ? `Jan ${fmtYear(t)}` : fmtMonth(t);
      if (x - (months[months.length - 1]?.x ?? 0) >= (small ? 62 : 70) && x < right - 12) months.push({ x, text });
    });

    const paths = lines.map((l) => linePath(l.values.flatMap((v, i) => (v === null ? [] : [[X(i), Y(v)] as Point]))));
    const ends = lines.map((l) => Y(l.values[n - 1]!));
    return { small, h, top, low, right, names, X, Y, ticks, months, paths, ends, labels: spread(ends, top, low), xs: days.map((_, i) => X(i)) };
  }, [w, n, days, lines]);

  const { at, props } = useScrub(d?.xs ?? []);
  const i = at ?? n - 1;
  const x = d && at !== null ? d.xs[at] : 0;

  const tip = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = tip.current;
    if (!el || at === null) return;
    const beside = x + 14 + el.offsetWidth <= w ? x + 14 : x - 14 - el.offsetWidth;
    el.style.transform = `translate(${Math.round(Math.max(0, beside))}px,8px)`;
  });

  const rows = lines
    .map((l) => ({ ...l, value: l.values[i] }))
    .sort((a, b) => (b.value ?? -1) - (a.value ?? -1));
  const said = rows.map((l) => (l.value === null ? `${l.name} not trading yet` : `${l.name} ${fmt(l.value, 1)}, ${fmtPct(l.value - 100, true, 1)}`));

  return (
    <div
      ref={ref}
      className="relative h-[320px] cursor-crosshair touch-pan-y outline-offset-4 min-[661px]:h-[430px]"
      tabIndex={0}
      role="slider"
      aria-label="One year of prices, every stock starting at 100. Use the arrow keys to read a day."
      aria-valuemin={0}
      aria-valuemax={Math.max(0, n - 1)}
      aria-valuenow={Math.max(0, i)}
      aria-valuetext={n ? `${fmtDate(days[i])}. ${said.join(". ")}` : "No prices"}
      {...props}
    >
      {d && (
        <svg width={w} height={d.h} className="block" aria-hidden>
          {d.ticks.map((v) => (
            <g key={v}>
              <line x1={LEFT} x2={d.right} y1={r1(d.Y(v))} y2={r1(d.Y(v))} stroke="var(--rule)" />
              <text className="ax" x="0" y={r1(d.Y(v) + 4.5)}>
                {fmt(v, 0)}
              </text>
            </g>
          ))}
          <line x1={LEFT} x2={d.right} y1={r1(d.Y(100))} y2={r1(d.Y(100))} stroke="var(--field)" strokeDasharray="1.5 5" strokeLinecap="round" strokeWidth="1.5" />
          <text className="ax" x="0" y={r1(d.Y(100) + 4.5)} style={{ fill: "var(--ink)", fontWeight: 500 }}>
            100
          </text>
          {d.months.map((m) => (
            <text key={m.x} className="ax" x={r1(m.x)} y={d.h - 6} textAnchor="middle">
              {m.text}
            </text>
          ))}
          {at !== null && <line x1={r1(x)} x2={r1(x)} y1={d.top - 8} y2={d.low + 8} stroke="var(--ink)" />}
          {lines.map((l, k) => {
            const v = l.values[i];
            return (
              <g key={l.symbol}>
                <path d={d.paths[k]} fill="none" stroke={l.colour} strokeWidth="2" strokeLinejoin="round" />
                <path d={`M${r1(d.right + 3)},${r1(d.ends[k])}L${r1(d.right + 14)},${r1(d.labels[k])}`} stroke={l.colour} strokeWidth="1.5" />
                <text x={r1(d.right + 19)} y={r1(d.labels[k] + 5)} fontSize="14">
                  <tspan fill="var(--ink)" fontWeight="500">
                    {d.names[k]}
                  </tspan>
                  {!d.small && (
                    <tspan dx="7" className={changeClass(l.change)} fill="currentColor">
                      {fmtPct(l.change, true, 1)}
                    </tspan>
                  )}
                </text>
                {v !== null && (
                  <circle cx={r1(d.xs[i])} cy={r1(d.Y(v))} r="4.5" fill={l.colour} stroke="var(--ground)" strokeWidth="2" />
                )}
              </g>
            );
          })}
        </svg>
      )}
      <div ref={tip} className={cn("tip", d && at !== null && "on")}>
        {d && at !== null && (
          <>
            {fmtDate(days[at])}
            {rows.map((l) => (
              <div key={l.symbol} className="mt-1 grid grid-cols-[12px_minmax(70px,1fr)_48px_72px] items-center gap-x-2">
                <i className="h-[3px]" style={{ background: l.colour, boxShadow: "0 0 0 1px #ffffff66" }} />
                <span>{l.short.length <= 18 ? l.short : l.symbol}</span>
                {l.value === null ? (
                  <span className="col-span-2 text-right">no price yet</span>
                ) : (
                  <>
                    <b className="text-right">{fmt(l.value, 1)}</b>
                    <span className="text-right">
                      <Change value={l.value - 100} digits={1} />
                    </span>
                  </>
                )}
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
